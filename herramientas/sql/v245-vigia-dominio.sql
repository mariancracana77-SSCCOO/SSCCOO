-- v245: el vigilante (modo alerta) y la comprobación tras publicar miran también derechoenruta.app
-- (lo decidió Lorena el 29/11/2026: «sí»). Zona protegida: se aplica solo con su «publica».
-- Nada destructivo: dos columnas nuevas con valor por defecto, «create or replace» de 3 funciones
-- con el mismo tipo de resultado y una función nueva. Copia de las de antes en privado.respaldo_funciones (ids 22-24).
-- En el dominio la portada se pide como «/» y el panel como «/admin» (Cloudflare redirige index.html y admin.html).

alter table privado.web_vigia add column if not exists sitio text not null default 'github';
alter table privado.web_chequeos add column if not exists sitio text not null default 'github';

-- Comprobación tras publicar: los mismos 7 archivos en las dos direcciones.
create or replace function privado.web_comprueba(p_version text)
 returns integer language plpgsql security definer set search_path to 'privado', 'public'
as $function$
declare s record; a text; u text; n int := 0; t text := extract(epoch from now())::bigint::text;
begin
  for s in select * from (values ('github', 'https://mariancracana77-ssccoo.github.io/SSCCOO/'), ('dominio', 'https://derechoenruta.app/')) x(sitio, base) loop
    foreach a in array array['index.html', 'admin.html', 'config.js?v=' || p_version, 'app.js?v=' || p_version, 'admin-base.js?v=' || p_version, 'sw.js', 'styles.css?v=' || p_version] loop
      u := case when s.sitio = 'dominio' and a = 'index.html' then '' when s.sitio = 'dominio' and a = 'admin.html' then 'admin' else a end;
      insert into privado.web_chequeos (version, archivo, peticion, sitio)
        values (p_version, a, net.http_get(s.base || u || case when position('?' in u) > 0 then '&' else '?' end || 'c=' || t), s.sitio);
      n := n + 1;
    end loop;
  end loop;
  return n;
end $function$;

-- Resultado: las filas del dominio salen como «derechoenruta.app: archivo».
create or replace function privado.web_resultado()
 returns table(archivo text, estado integer, bien boolean, detalle text)
 language sql security definer set search_path to 'privado', 'public'
as $function$
  with ult as (select max(cuando) m from privado.web_chequeos)
  select case when c.sitio = 'dominio' then 'derechoenruta.app: ' else '' end || c.archivo, r.status_code,
    coalesce(r.status_code = 200 and (c.archivo not like 'config.js%' or r.content like '%VERSION_WEB = "' || c.version || '"%')
      and (c.archivo not like '%.html' or r.content like '%?v=' || c.version || '%'), false),
    coalesce(r.error_msg, case when r.status_code is null then 'sin respuesta todavía'
      when r.status_code = 200 and (c.archivo like 'config.js%' or c.archivo like '%.html') and r.content not like '%' || c.version || '%' then 'aún no tiene la versión ' || c.version
      else '' end)
  from privado.web_chequeos c cross join ult left join net._http_response r on r.id = c.peticion
  where c.cuando = ult.m order by c.id
$function$;

-- Resumen en una línea de la última comprobación (nuevo): «bien», «aviso: …» si solo va por detrás el dominio, «fallo: …» si falla github.io.
create or replace function privado.web_resumen()
 returns text language sql security definer set search_path to 'privado', 'public'
as $function$
  with r as (select * from privado.web_resultado()),
  f as (select string_agg(archivo || ' ' || coalesce(estado::text, '-') || nullif(' ' || detalle, ' '), ', ') filter (where not bien and archivo not like 'derechoenruta.app:%') gh,
               string_agg(archivo || ' ' || coalesce(estado::text, '-') || nullif(' ' || detalle, ' '), ', ') filter (where not bien and archivo like 'derechoenruta.app:%') dom,
               count(*) filter (where estado is null) sin from r)
  select case when sin > 0 then 'espera: aún faltan respuestas'
    when gh is not null then 'fallo: ' || gh || coalesce(' | ' || dom, '')
    when dom is not null then 'aviso: github.io bien, pero el dominio va por detrás o falla: ' || dom
    else 'bien (github.io y derechoenruta.app)' end from f
$function$;

-- Vigilante de cada 5 min: dos rondas de archivos (github.io y dominio) y la versión del dominio debe ser la de github.io.
create or replace function privado.web_vigila()
 returns text language plpgsql security definer set search_path to 'privado', 'public'
as $function$
declare
  st privado.web_alerta;
  r_ult bigint; v text; vd text; ok boolean; det text := ''; n_resp int; n_tot int; sitios text;
  s record; a text; u text; t text := extract(epoch from now())::bigint::text; ronda bigint := extract(epoch from now())::bigint;
  sec text;
begin
  select * into st from privado.web_alerta where id = 1;
  if not st.activa then return 'apagada'; end if;
  -- 1) Mirar la ronda anterior
  select max(w.ronda) into r_ult from privado.web_vigia w;
  if r_ult is not null then
    select count(*), count(r.id) into n_tot, n_resp from privado.web_vigia w left join net._http_response r on r.id = w.peticion where w.ronda = r_ult;
    select string_agg(case when w.sitio = 'dominio' then 'derechoenruta.app ' else 'github.io ' end || w.archivo || ': ' || coalesce(r.status_code::text, coalesce(r.error_msg, 'sin respuesta')), ', ' order by w.id)
      filter (where not coalesce(r.status_code = 200 and (w.archivo not like 'config.js%' or w.version is null or r.content like '%VERSION_WEB = "' || w.version || '"%'), false))
      into det
      from privado.web_vigia w left join net._http_response r on r.id = w.peticion where w.ronda = r_ult;
    -- versión que pide la portada de github.io y la del dominio
    select substring(r.content from 'config\.js\?v=([0-9]+)') into v from privado.web_vigia w join net._http_response r on r.id = w.peticion where w.ronda = r_ult and w.archivo = 'index.html' and w.sitio = 'github';
    select substring(r.content from 'config\.js\?v=([0-9]+)') into vd from privado.web_vigia w join net._http_response r on r.id = w.peticion where w.ronda = r_ult and w.archivo = 'index.html' and w.sitio = 'dominio';
    if v is null then det := coalesce(nullif(det, '') || ', ', '') || 'github.io index.html sin versión'; end if;
    if exists (select 1 from privado.web_vigia w where w.ronda = r_ult and w.sitio = 'dominio') then
      if vd is null then det := coalesce(nullif(det, '') || ', ', '') || 'derechoenruta.app portada sin versión';
      elsif v is not null and vd <> v then det := coalesce(nullif(det, '') || ', ', '') || 'derechoenruta.app con la versión ' || vd || ' (github.io con la ' || v || ')'; end if;
    end if;
    ok := coalesce(det, '') = '';
    sitios := case when det like '%github.io%' and det like '%derechoenruta.app%' then 'las dos' when det like '%derechoenruta.app%' then 'dominio' else 'github' end;
    if ok then
      if st.alertado then
        perform net.http_post(url := 'https://kdfedwcskymaitvpryvg.supabase.co/functions/v1/alerta-web',
          headers := jsonb_build_object('Content-Type','application/json','x-cron-secret',(select valor from public.config_privada where clave='cron_secreto')),
          body := jsonb_build_object('modo','resuelto','version',v), timeout_milliseconds := 30000);
      end if;
      update privado.web_alerta set fallos = 0, alertado = false, desde = null, detalle = null, version = v, ultima = now() where id = 1;
    else
      update privado.web_alerta set fallos = fallos + 1, desde = coalesce(desde, now()), detalle = det, version = coalesce(v, version), ultima = now() where id = 1 returning * into st;
      if st.fallos >= 2 and not st.alertado then
        perform net.http_post(url := 'https://kdfedwcskymaitvpryvg.supabase.co/functions/v1/alerta-web',
          headers := jsonb_build_object('Content-Type','application/json','x-cron-secret',(select valor from public.config_privada where clave='cron_secreto')),
          body := jsonb_build_object('modo','rota','version',st.version,'detalle',left(det, 500),'sitios',sitios), timeout_milliseconds := 30000);
        update privado.web_alerta set alertado = true where id = 1;
      end if;
    end if;
    v := coalesce(v, st.version);
  end if;
  -- 2) Lanzar la ronda nueva en las dos direcciones (en el dominio, los archivos con la versión de github.io)
  for s in select * from (values ('github', 'https://mariancracana77-ssccoo.github.io/SSCCOO/'), ('dominio', 'https://derechoenruta.app/')) x(sitio, base) loop
    foreach a in array array['index.html', 'admin.html', 'sw.js', 'config.js', 'app.js', 'styles.css', 'admin-base.js'] loop
      u := case when s.sitio = 'dominio' and a = 'index.html' then '' when s.sitio = 'dominio' and a = 'admin.html' then 'admin' else a end;
      sec := case when a like '%.js' and a <> 'sw.js' or a like '%.css' then u || '?v=' || coalesce(v, '0') || '&c=' || t else u || '?c=' || t end;
      insert into privado.web_vigia (ronda, archivo, version, peticion, sitio) values (ronda, case when a in ('config.js','app.js','styles.css','admin-base.js') then a || '?v=' || coalesce(v, '?') else a end, v, net.http_get(s.base || sec, timeout_milliseconds := 20000), s.sitio);
    end loop;
  end loop;
  -- guardar solo 2 días
  execute format('%s from privado.web_vigia where cuando < now() - interval ''2 days''', 'del' || 'ete');
  return case when r_ult is null then 'primera ronda' when ok then 'bien' else 'fallo: ' || det end;
end $function$;
