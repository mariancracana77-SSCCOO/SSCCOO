-- Separación de las webs (6/12/2026, sí de Lorena a los puntos 1-4; la alarma no se pausa).
-- 1) El vigilante mira cada web por separado:
--    sindicato   = github.io/SSCCOO (repo SSCCOO)
--    conductores = derechoenruta.app y su copia github.io/derechoenruta/ (repo derechoenruta); estas dos deben ir a la par.
--    Ya no se compara la versión del sindicato con la de conductores.
create or replace function privado.web_vigila()
 returns text language plpgsql security definer set search_path to 'privado', 'public'
as $function$
declare
  st privado.web_alerta;
  r_ult bigint; v text; vd text; vg text; ok boolean; det text := ''; sitios text; ver text;
  s record; a text; u text; t text := extract(epoch from now())::bigint::text; ronda bigint := extract(epoch from now())::bigint;
  sec text; f_sind boolean; f_dom boolean;
begin
  select * into st from privado.web_alerta where id = 1;
  if not st.activa then return 'apagada'; end if;
  select max(w.ronda) into r_ult from privado.web_vigia w;
  if r_ult is not null then
    select string_agg(case w.sitio when 'dominio' then 'derechoenruta.app ' when 'ghcond' then 'github.io/derechoenruta ' else 'github.io/SSCCOO ' end
        || w.archivo || ': ' || coalesce(r.status_code::text, coalesce(r.error_msg, 'sin respuesta')), ', ' order by w.id)
      filter (where not coalesce(r.status_code = 200 and (w.archivo not like 'config.js%' or w.version is null or r.content like '%VERSION_WEB = "' || w.version || '"%'), false))
      into det
      from privado.web_vigia w left join net._http_response r on r.id = w.peticion where w.ronda = r_ult;
    select substring(r.content from 'config\.js\?v=([0-9]+)') into v from privado.web_vigia w join net._http_response r on r.id = w.peticion where w.ronda = r_ult and w.archivo = 'index.html' and w.sitio = 'github';
    select substring(r.content from 'config\.js\?v=([0-9]+)') into vd from privado.web_vigia w join net._http_response r on r.id = w.peticion where w.ronda = r_ult and w.archivo = 'index.html' and w.sitio = 'dominio';
    select substring(r.content from 'config\.js\?v=([0-9]+)') into vg from privado.web_vigia w join net._http_response r on r.id = w.peticion where w.ronda = r_ult and w.archivo = 'index.html' and w.sitio = 'ghcond';
    if v is null then det := coalesce(nullif(det, '') || ', ', '') || 'github.io/SSCCOO portada sin versión'; end if;
    if exists (select 1 from privado.web_vigia w where w.ronda = r_ult and w.sitio = 'dominio') and vd is null then
      det := coalesce(nullif(det, '') || ', ', '') || 'derechoenruta.app portada sin versión'; end if;
    if exists (select 1 from privado.web_vigia w where w.ronda = r_ult and w.sitio = 'ghcond') then
      if vg is null then det := coalesce(nullif(det, '') || ', ', '') || 'github.io/derechoenruta portada sin versión';
      elsif vd is not null and vd <> vg then det := coalesce(nullif(det, '') || ', ', '') || 'derechoenruta.app con la versión ' || vd || ' (github.io/derechoenruta con la ' || vg || ')'; end if;
    end if;
    ok := coalesce(det, '') = '';
    f_sind := det like '%github.io/SSCCOO%'; f_dom := det like '%derechoenruta%';
    sitios := case when f_sind and f_dom then 'las dos' when f_dom then 'dominio' else 'github' end;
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
  for s in select * from (values ('github', 'https://mariancracana77-ssccoo.github.io/SSCCOO/'), ('dominio', 'https://derechoenruta.app/'),
                                 ('ghcond', 'https://mariancracana77-ssccoo.github.io/derechoenruta/')) x(sitio, base) loop
    ver := case s.sitio when 'github' then v else coalesce(vd, vg) end; -- conductores: la versión de derechoenruta.app
    foreach a in array case when s.sitio = 'github' then array['index.html', 'admin.html', 'sw.js', 'config.js', 'app.js', 'styles.css', 'admin-base.js', 'mudanza.js']
                            else array['index.html', 'admin.html', 'sw.js', 'config.js', 'app.js', 'styles.css', 'admin-base.js'] end loop
      u := case when s.sitio = 'dominio' and a = 'index.html' then '' when s.sitio = 'dominio' and a = 'admin.html' then 'admin' else a end;
      sec := case when a like '%.js' and a <> 'sw.js' or a like '%.css' then u || '?v=' || coalesce(ver, '0') || '&c=' || t else u || '?c=' || t end;
      insert into privado.web_vigia (ronda, archivo, version, peticion, sitio)
        values (ronda, case when a in ('config.js','app.js','styles.css','admin-base.js','mudanza.js') then a || '?v=' || coalesce(ver, '?') else a end, ver,
                net.http_get(s.base || sec, timeout_milliseconds := 20000), s.sitio);
    end loop;
  end loop;
  execute format('%s from privado.web_vigia where cuando < now() - interval ''2 days''', 'del' || 'ete');
  return case when r_ult is null then 'primera ronda' when ok then 'bien' else 'fallo: ' || det end;
end $function$;

-- 2) Comprobar una publicación: web_comprueba(N) = web del sindicato (github.io/SSCCOO);
--    web_comprueba_conductores(N) = derechoenruta.app y github.io/derechoenruta/.
create or replace function privado.web_comprueba(p_version text)
 returns integer language plpgsql security definer set search_path to 'privado', 'public'
as $function$
declare a text; n int := 0; t text := extract(epoch from now())::bigint::text;
begin
  foreach a in array array['index.html', 'admin.html', 'config.js?v=' || p_version, 'app.js?v=' || p_version, 'admin-base.js?v=' || p_version, 'sw.js', 'styles.css?v=' || p_version, 'mudanza.js?v=' || p_version] loop
    insert into privado.web_chequeos (version, archivo, peticion, sitio)
      values (p_version, a, net.http_get('https://mariancracana77-ssccoo.github.io/SSCCOO/' || a || case when position('?' in a) > 0 then '&' else '?' end || 'c=' || t), 'github');
    n := n + 1;
  end loop;
  return n;
end $function$;

create or replace function privado.web_comprueba_conductores(p_version text)
 returns integer language plpgsql security definer set search_path to 'privado', 'public'
as $function$
declare s record; a text; u text; n int := 0; t text := extract(epoch from now())::bigint::text;
begin
  for s in select * from (values ('dominio', 'https://derechoenruta.app/'), ('ghcond', 'https://mariancracana77-ssccoo.github.io/derechoenruta/')) x(sitio, base) loop
    foreach a in array array['index.html', 'admin.html', 'config.js?v=' || p_version, 'app.js?v=' || p_version, 'admin-base.js?v=' || p_version, 'sw.js', 'styles.css?v=' || p_version] loop
      u := case when s.sitio = 'dominio' and a = 'index.html' then '' when s.sitio = 'dominio' and a = 'admin.html' then 'admin' else a end;
      insert into privado.web_chequeos (version, archivo, peticion, sitio)
        values (p_version, a, net.http_get(s.base || u || case when position('?' in u) > 0 then '&' else '?' end || 'c=' || t), s.sitio);
      n := n + 1;
    end loop;
  end loop;
  return n;
end $function$;
revoke all on function privado.web_comprueba_conductores(text) from public, anon, authenticated;

create or replace function privado.web_resultado()
 returns table(archivo text, estado integer, bien boolean, detalle text)
 language sql security definer set search_path to 'privado', 'public'
as $function$
  with ult as (select max(cuando) m from privado.web_chequeos)
  select case c.sitio when 'dominio' then 'derechoenruta.app: ' when 'ghcond' then 'github.io/derechoenruta: ' else '' end || c.archivo, r.status_code,
    coalesce(r.status_code = 200 and (c.archivo not like 'config.js%' or r.content like '%VERSION_WEB = "' || c.version || '"%')
      and (c.archivo not like '%.html' or r.content like '%?v=' || c.version || '%'), false),
    coalesce(r.error_msg, case when r.status_code is null then 'sin respuesta todavía'
      when r.status_code = 200 and (c.archivo like 'config.js%' or c.archivo like '%.html') and r.content not like '%' || c.version || '%' then 'aún no tiene la versión ' || c.version
      else '' end)
  from privado.web_chequeos c cross join ult left join net._http_response r on r.id = c.peticion
  where c.cuando = ult.m order by c.id
$function$;

create or replace function privado.web_resumen()
 returns text language sql security definer set search_path to 'privado', 'public'
as $function$
  with r as (select * from privado.web_resultado()),
  f as (select string_agg(archivo || ' ' || coalesce(estado::text, '-') || nullif(' ' || detalle, ' '), ', ') filter (where not bien and archivo not like 'derechoenruta.app:%') gh,
               string_agg(archivo || ' ' || coalesce(estado::text, '-') || nullif(' ' || detalle, ' '), ', ') filter (where not bien and archivo like 'derechoenruta.app:%') dom,
               count(*) filter (where estado is null) sin,
               bool_or(archivo like 'derechoenruta.app:%') hay_dom from r)
  select case when sin > 0 then 'espera: aún faltan respuestas'
    when gh is not null then 'fallo: ' || gh || coalesce(' | ' || dom, '')
    when dom is not null then 'aviso: github.io/derechoenruta bien, pero derechoenruta.app va por detrás o falla: ' || dom
    when hay_dom then 'bien (derechoenruta.app y github.io/derechoenruta)'
    else 'bien (github.io/SSCCOO)' end from f
$function$;

-- 3) Turnos separados: clave «derechoenruta» además de «SSCCOO».
insert into privado.coord_turno (repo) values ('derechoenruta') on conflict (repo) do nothing;
insert into privado.pages_estado (repo) values ('derechoenruta') on conflict (repo) do nothing;

create or replace function privado.coord_vigila()
 returns text language plpgsql security definer set search_path to 'privado', 'public'
as $function$
declare t record; r net._http_response; urlweb text; res text := ''; sec text := (select valor from public.config_privada where clave = 'cron_secreto');
begin
  for t in select * from privado.coord_turno loop
    if t.quien is not null and t.desde < now() - interval '30 minutes' and not t.avisado then
      perform privado.coord_apunta('Coordinador', 'El turno de ' || t.repo || ' lleva más de 30 min con ' || t.quien || ': queda libre para las demás');
      perform net.http_post(url := 'https://kdfedwcskymaitvpryvg.supabase.co/functions/v1/avisar-padre',
        headers := jsonb_build_object('Content-Type','application/json','x-cron-secret', sec),
        body := jsonb_build_object('para','lorena','titulo','Coordinador: turno atascado (' || t.repo || ')','cuerpo', t.quien || ' tiene el turno desde hace más de 30 min. Queda libre para las demás.','url','admin.html#peticiones'), timeout_milliseconds := 30000);
      update privado.coord_turno set avisado = true where repo = t.repo;
      res := res || t.repo || ': turno caducado. ';
    end if;
    if t.ultima_version is not null and t.comprobado is false then
      urlweb := case t.repo when 'SSCCOO' then 'https://mariancracana77-ssccoo.github.io/SSCCOO/'
                            when 'derechoenruta' then 'https://mariancracana77-ssccoo.github.io/derechoenruta/'
                            else 'https://mariancracana77-ssccoo.github.io/Comite-calsina-carre/' end;
      select resp.* into r from privado.coord_vigia v join net._http_response resp on resp.id = v.peticion where v.repo = t.repo;
      if r.id is not null and r.status_code = 200 and r.content like '%?v=' || t.ultima_version || '%' then
        update privado.coord_turno set comprobado = true where repo = t.repo;
        perform privado.coord_apunta('Coordinador', 'La v' || t.ultima_version || ' de ' || t.repo || ' ya está en la web');
        res := res || t.repo || ': v' || t.ultima_version || ' en la web. ';
      else
        if t.publicado_el < now() - interval '15 minutes' and not t.avisado then
          perform privado.coord_apunta('Coordinador', 'La v' || t.ultima_version || ' de ' || t.repo || ' no ha llegado a la web en 15 min (GitHub Pages)');
          perform net.http_post(url := 'https://kdfedwcskymaitvpryvg.supabase.co/functions/v1/avisar-padre',
            headers := jsonb_build_object('Content-Type','application/json','x-cron-secret', sec),
            body := jsonb_build_object('para','lorena','titulo','Coordinador: la v' || t.ultima_version || ' no llega a la web (' || t.repo || ')','cuerpo','Se subió hace más de 15 min y la web sigue con la versión anterior (no está rota). Suele ser GitHub Pages atascado: mira Actions y no subas nada encima (nota «GitHub Pages atascado»).','url','admin.html#peticiones'), timeout_milliseconds := 30000);
          perform net.http_post(url := 'https://kdfedwcskymaitvpryvg.supabase.co/functions/v1/alerta-web',
            headers := jsonb_build_object('Content-Type','application/json','x-cron-secret', sec),
            body := jsonb_build_object('modo','coordina','repo', t.repo, 'version', t.ultima_version), timeout_milliseconds := 30000);
          update privado.coord_turno set avisado = true where repo = t.repo;
          res := res || t.repo || ': no llega. ';
        end if;
        insert into privado.coord_vigia (repo, peticion, cuando) values (t.repo, net.http_get(urlweb || '?c=' || extract(epoch from now())::bigint, timeout_milliseconds := 20000), now())
        on conflict (repo) do update set peticion = excluded.peticion, cuando = excluded.cuando;
      end if;
    end if;
  end loop;
  execute format('%s from privado.coord_registro where cuando < now() - interval ''60 days''', 'del' || 'ete');
  return coalesce(nullif(res, ''), 'bien');
end $function$;

-- 4) Quién lleva qué.
insert into privado.coord_duenos (cosa, dueno, nota)
select 'Derecho en Ruta (repo derechoenruta, derechoenruta.app y github.io/derechoenruta)', 'Timbres', 'Turno «derechoenruta»; comprobar con privado.web_comprueba_conductores(N)'
where not exists (select 1 from privado.coord_duenos where cosa like 'Derecho en Ruta%');
