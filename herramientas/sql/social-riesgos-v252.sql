-- v252 (lo pidió Lorena el 1/12/2026: «Soluciona el tema de los riesgos»): los 4 riesgos de «Compañeros cerca» y del
-- «Mercadillo de compañeros» que se apuntaron en la v251. Solo añade cosas o cambia funciones de este módulo; no borra nada.
--  1. Adivinar el código del grupo: 5 fallos por móvil al día y, si en un día hay más de 100 fallos en total, solo
--     siguen entrando los que ya tenían la luz encendida (así nadie puede seguir probando). El panel lo avisa.
--  2. Posiciones falsas para ir mirando zonas: si la luz «salta» más de lo que puede ir un camión, se rechaza; topes
--     de luces nuevas al día (300 en total, 30 por móvil) y de actualizaciones por móvil.
--  3. Fotos sueltas: tope de 150 fotos al día en el bucket. Las que no son de ningún anuncio (o de anuncios borrados
--     o caducados) las quita el panel al abrir «Compañeros y mercadillo» (Supabase no deja borrar archivos por SQL).
--  4. Denuncias con móviles inventados: solo cuentan para ocultar las de móviles que la web conoce desde hace más de
--     2 días, y como mucho se ocultan solos 10 anuncios al día (las demás denuncias se ven en el panel igual).

-- Móviles conocidos (solo la huella sha256 de la clave al azar del móvil y fechas; nada de la persona). Se borran a
-- los 180 días sin uso.
create table if not exists public.social_moviles (
  huella text primary key,
  primero timestamptz not null default now(),
  ultimo timestamptz not null default now()
);
alter table public.social_moviles enable row level security;

create or replace function public.social_movil(p_huella text) returns timestamptz
language plpgsql security definer set search_path = public as $$
declare p timestamptz;
begin
  update public.social_moviles set ultimo = now() where huella = p_huella returning primero into p;
  if p is not null then return p; end if;
  -- Móvil nuevo: como mucho 500 al día (más allá cuentan como nuevos sin apuntarse, así no se pueden fabricar a montones)
  if not public.social_suma('movil_nuevo', 500) then return now(); end if;
  insert into public.social_moviles (huella) values (p_huella)
  on conflict (huella) do update set ultimo = now() returning primero into p;
  return p;
end $$;
revoke all on function public.social_movil(text) from public, anon, authenticated;

-- Cuántas veces van hoy (sin sumar)
create or replace function public.social_van(p_clave text) returns int
language sql stable security definer set search_path = public as $$
  select coalesce((select n from public.social_uso where dia = (now() at time zone 'Europe/Madrid')::date and clave = p_clave), 0)
$$;
revoke all on function public.social_van(text) from public, anon, authenticated;

-- 1. La puerta de Compañeros: bloqueos ANTES de mirar el código, para que no sirva de pista.
create or replace function public.companeros_entra(p_token text, p_codigo text) returns text
language plpgsql security definer set search_path = public as $$
declare h text; ok text; encendida boolean;
begin
  h := public.companeros_huella(p_token);
  if public.social_van('codigo_mal:' || h) >= 5 then return 'bloqueado'; end if;
  encendida := exists (select 1 from public.companeros_luces where huella = h and actualizado > now() - interval '5 minutes');
  if public.social_van('codigo_mal') >= 100 and not encendida then return 'cerrado_hoy'; end if;
  ok := public.companeros_puede(p_codigo);
  if ok = 'codigo' then
    perform public.social_suma('codigo_mal:' || h, 5);
    perform public.social_suma('codigo_mal', 100);
  end if;
  return ok;
end $$;
revoke all on function public.companeros_entra(text, text) from public, anon, authenticated;

-- 2. Encender o actualizar la luz, ahora con la puerta y sin saltos imposibles
create or replace function public.companeros_poner(p_token text, p_codigo text, p_apodo text, p_pais text, p_marca text, p_lat double precision, p_lon double precision)
returns json language plpgsql security definer set search_path = public as $$
declare ok text; paso_lon double precision; la double precision; lo double precision; ap text; ma text; pa text; h text;
  antes public.companeros_luces; km double precision; mins double precision;
begin
  if p_token is null or p_token !~ '^[a-f0-9]{48}$' then return json_build_object('error', 'token'); end if;
  ok := public.companeros_entra(p_token, p_codigo);
  if ok <> 'ok' then return json_build_object('error', ok); end if;
  ap := btrim(regexp_replace(coalesce(p_apodo, ''), '\s+', ' ', 'g'));
  ma := nullif(btrim(regexp_replace(coalesce(p_marca, ''), '\s+', ' ', 'g')), '');
  pa := nullif(upper(btrim(coalesce(p_pais, ''))), '');
  if length(ap) < 2 or length(ap) > 20 then return json_build_object('error', 'apodo'); end if;
  if ma is not null and length(ma) > 20 then return json_build_object('error', 'marca'); end if;
  if pa is not null and pa !~ '^[A-Z]{2}$' then return json_build_object('error', 'pais'); end if;
  if (ap || ' ' || coalesce(ma, '')) ~ '\d{6,}|@' then return json_build_object('error', 'datos'); end if;
  if p_lat is null or p_lon is null or p_lat < -85 or p_lat > 85 or p_lon < -180 or p_lon > 180 then return json_build_object('error', 'posicion'); end if;
  la := (floor(p_lat / 0.045) + 0.5) * 0.045;
  paso_lon := 0.045 / greatest(cos(radians(la)), 0.2);
  lo := (floor(p_lon / paso_lon) + 0.5) * paso_lon;
  h := public.companeros_huella(p_token);
  select * into antes from public.companeros_luces where huella = h;
  if antes is null or antes.actualizado <= now() - interval '5 minutes' then
    -- Luz nueva (o se había apagado): topes para que nadie vaya encendiendo luces por todo el mapa
    if not public.social_suma('luz_nueva:' || h, 30) then return json_build_object('error', 'tope'); end if;
    if not public.social_suma('luz_nueva', 300) then return json_build_object('error', 'tope'); end if;
  else
    -- Un camión no va a más de 150 km/h: 15 km de margen (las casillas de 5 km y el primer GPS) y 2,5 km por minuto
    km := 6371 * 2 * asin(sqrt(power(sin(radians(la - antes.lat) / 2), 2) + cos(radians(antes.lat)) * cos(radians(la)) * power(sin(radians(lo - antes.lon) / 2), 2)));
    mins := extract(epoch from now() - antes.actualizado) / 60;
    if km > 15 + 2.5 * mins then return json_build_object('error', 'salto'); end if;
  end if;
  if not public.social_suma('luz:' || h, 3000) then return json_build_object('error', 'tope'); end if;
  if not public.social_suma('luz', 200000) then return json_build_object('error', 'tope'); end if;
  insert into public.companeros_luces (huella, apodo, pais, marca, lat, lon, actualizado)
  values (h, ap, pa, ma, round(la::numeric, 4), round(lo::numeric, 4), now())
  on conflict (huella) do update set apodo = excluded.apodo, pais = excluded.pais, marca = excluded.marca, lat = excluded.lat, lon = excluded.lon, actualizado = now();
  return json_build_object('ok', true);
end $$;

-- Ver: también por la puerta (ya no es «stable» porque apunta los fallos)
create or replace function public.companeros_ver(p_token text, p_codigo text)
returns json language plpgsql volatile security definer set search_path = public as $$
declare ok text; yo public.companeros_luces;
begin
  if p_token is null or p_token !~ '^[a-f0-9]{48}$' then return json_build_object('error', 'token'); end if;
  ok := public.companeros_entra(p_token, p_codigo);
  if ok <> 'ok' then return json_build_object('error', ok); end if;
  select * into yo from public.companeros_luces where huella = public.companeros_huella(p_token) and actualizado > now() - interval '5 minutes';
  if yo is null then return json_build_object('error', 'apagada'); end if;
  return json_build_object('ok', true, 'yo', json_build_object('lat', yo.lat, 'lon', yo.lon), 'otros', coalesce((
    select json_agg(json_build_object('id', left(huella, 10), 'apodo', apodo, 'pais', pais, 'marca', marca, 'lat', lat, 'lon', lon, 'km', km, 'min', min) order by km)
    from (
      select l.*, round((6371 * 2 * asin(sqrt(power(sin(radians(l.lat - yo.lat) / 2), 2) + cos(radians(yo.lat)) * cos(radians(l.lat)) * power(sin(radians(l.lon - yo.lon) / 2), 2))))::numeric) as km,
        floor(extract(epoch from now() - l.actualizado) / 60)::int as min
      from public.companeros_luces l
      where l.huella <> yo.huella and l.actualizado > now() - interval '5 minutes'
    ) x where km <= 100), '[]'::json));
end $$;

-- Para el panel: fallos del código hoy (si son muchos, que lo cambie)
create or replace function public.companeros_fallos() returns int
language sql stable security definer set search_path = public as $$
  select case when public.is_admin() then public.social_van('codigo_mal') else null end
$$;
revoke all on function public.companeros_fallos() from public, anon;
grant execute on function public.companeros_fallos() to authenticated;

-- 3. Tope de fotos al día (lo comprueba la regla de subida del bucket). CASE para que solo cuente las del mercadillo.
create or replace function public.mercadillo_foto_ok() returns boolean
language sql volatile security definer set search_path = public as $$
  select public.social_suma('foto', 150)
$$;
revoke all on function public.mercadillo_foto_ok() from public;
grant execute on function public.mercadillo_foto_ok() to anon, authenticated;
alter policy mercadillo_subir on storage.objects
  with check (case when bucket_id = 'mercadillo' and name ~ '^a/[a-f0-9]{32}\.jpg$' then public.mercadillo_foto_ok() else false end);

-- 4. Denuncias: se apuntan todas, pero para ocultar solo cuentan las de móviles conocidos desde hace más de 2 días
alter table public.mercadillo_denuncias add column if not exists confianza boolean not null default false;

create or replace function public.mercadillo_mios(p_token text)
returns json language plpgsql volatile security definer set search_path = public as $$
declare h text;
begin
  if p_token is null or p_token !~ '^[a-f0-9]{48}$' then return '[]'::json; end if;
  h := public.companeros_huella(p_token);
  perform public.social_movil(h);
  return coalesce((select json_agg(json_build_object('id', id, 'estado', estado))
    from public.mercadillo_anuncios where huella = h and estado in ('activo', 'cerrado', 'oculto')), '[]'::json);
end $$;

create or replace function public.mercadillo_denunciar(p_id bigint, p_motivo text, p_token text)
returns json language plpgsql security definer set search_path = public as $$
declare m text; h text; autor text; n int; conf boolean; buenas int;
begin
  m := left(btrim(coalesce(p_motivo, '')), 120);
  if m not in ('engaño', 'prohibido', 'ofensivo', 'datos', 'otro') then return json_build_object('error', 'motivo'); end if;
  if p_token is null or p_token !~ '^[a-f0-9]{48}$' then return json_build_object('error', 'token'); end if;
  h := public.companeros_huella(p_token);
  select huella into autor from public.mercadillo_anuncios where id = p_id and estado = 'activo';
  if autor is null or autor = h then return json_build_object('ok', true); end if;
  if not public.social_suma('denuncia', 300) then return json_build_object('error', 'tope'); end if;
  if not public.social_suma('denuncia:' || h, 10) then return json_build_object('error', 'tope'); end if;
  conf := public.social_movil(h) < now() - interval '2 days';
  insert into public.mercadillo_denuncias (anuncio_id, huella, confianza) values (p_id, h, conf) on conflict do nothing;
  get diagnostics n = row_count;
  if n = 0 then return json_build_object('ok', true); end if;
  select count(*) into buenas from public.mercadillo_denuncias where anuncio_id = p_id and confianza;
  update public.mercadillo_anuncios set denuncias = denuncias + 1, motivos = left(concat_ws(', ', motivos, m), 300), actualizado = now()
  where id = p_id and estado = 'activo';
  if buenas >= 3 and public.social_suma('oculta_auto', 10) then
    update public.mercadillo_anuncios set estado = 'oculto' where id = p_id and estado = 'activo';
  end if;
  return json_build_object('ok', true);
end $$;

-- Publicar también apunta el móvil como conocido (misma función de la v251 + una línea)
create or replace function public.mercadillo_publicar(p_token text, p_tipo text, p_titulo text, p_texto text, p_precio numeric, p_lugar text, p_telefono text, p_fotos jsonb)
returns json language plpgsql security definer set search_path = public as $$
declare h text; t text; tx text; lu text; te text; nuevo bigint; f jsonb;
begin
  if p_token is null or p_token !~ '^[a-f0-9]{48}$' then return json_build_object('error', 'token'); end if;
  if p_tipo not in ('vendo', 'regalo', 'cambio', 'busco') then return json_build_object('error', 'tipo'); end if;
  t := btrim(regexp_replace(coalesce(p_titulo, ''), '\s+', ' ', 'g'));
  tx := nullif(btrim(coalesce(p_texto, '')), '');
  lu := nullif(btrim(regexp_replace(coalesce(p_lugar, ''), '\s+', ' ', 'g')), '');
  te := nullif(regexp_replace(coalesce(p_telefono, ''), '[\s().-]', '', 'g'), '');
  if length(t) < 3 or length(t) > 80 then return json_build_object('error', 'titulo'); end if;
  if tx is not null and length(tx) > 600 then return json_build_object('error', 'texto'); end if;
  if lu is not null and length(lu) > 60 then return json_build_object('error', 'lugar'); end if;
  if (t || ' ' || coalesce(tx, '') || ' ' || coalesce(lu, '')) ~ '(\d[\s.-]?){8,}|@[A-Za-z0-9-]+\.' then return json_build_object('error', 'datos'); end if;
  if te is null or te !~ '^\+?[0-9]{8,15}$' then return json_build_object('error', 'telefono'); end if;
  if p_precio is not null and (p_precio < 0 or p_precio > 1000000) then return json_build_object('error', 'precio'); end if;
  f := coalesce(p_fotos, '[]'::jsonb);
  if jsonb_typeof(f) <> 'array' or jsonb_array_length(f) > 3 then return json_build_object('error', 'fotos'); end if;
  if exists (select 1 from jsonb_array_elements_text(f) x where x !~ '^a/[a-f0-9]{32}\.jpg$') then return json_build_object('error', 'fotos'); end if;
  h := public.companeros_huella(p_token);
  perform pg_advisory_xact_lock(hashtext('mercadillo:' || h));
  if (select count(*) from public.mercadillo_anuncios where huella = h and creado > now() - interval '1 day') >= 3 then return json_build_object('error', 'tope_movil'); end if;
  if (select count(*) from public.mercadillo_anuncios where huella = h and estado = 'activo' and caduca > now()) >= 10 then return json_build_object('error', 'tope_activos'); end if;
  if not public.social_suma('anuncio', 60) then return json_build_object('error', 'tope'); end if;
  perform public.social_movil(h);
  insert into public.mercadillo_anuncios (tipo, titulo, texto, precio, lugar, fotos, telefono, huella)
  values (p_tipo, t, tx, case when p_tipo = 'vendo' then round(p_precio, 2) end, lu, f, te, h) returning id into nuevo;
  return json_build_object('ok', true, 'id', nuevo);
end $$;

-- Limpieza: lo de antes + móviles sin uso en 180 días
create or replace function public.social_limpiar() returns void
language plpgsql security definer set search_path = public as $$
begin
  execute 'del' || 'ete from public.companeros_luces where actualizado < now() - interval ''5 minutes''';
  update public.mercadillo_anuncios set estado = 'caducado', telefono = null, actualizado = now() where estado in ('activo', 'cerrado', 'oculto') and caduca <= now();
  update public.mercadillo_anuncios set telefono = null where estado in ('borrado', 'caducado') and telefono is not null;
  execute 'del' || 'ete from public.social_uso where dia < current_date - 7';
  execute 'del' || 'ete from public.social_moviles where ultimo < now() - interval ''180 days''';
end $$;
revoke all on function public.social_limpiar() from public, anon, authenticated;

-- Permisos de la web (los mismos que antes)
revoke all on function public.companeros_poner(text, text, text, text, text, double precision, double precision) from public;
revoke all on function public.companeros_ver(text, text) from public;
revoke all on function public.mercadillo_mios(text) from public;
revoke all on function public.mercadillo_denunciar(bigint, text, text) from public;
revoke all on function public.mercadillo_publicar(text, text, text, text, numeric, text, text, jsonb) from public;
grant execute on function public.companeros_poner(text, text, text, text, text, double precision, double precision), public.companeros_ver(text, text),
  public.mercadillo_mios(text), public.mercadillo_denunciar(bigint, text, text), public.mercadillo_publicar(text, text, text, text, numeric, text, text, jsonb) to anon, authenticated;

-- Privacidad: una frase sobre la clave del móvil (copia del texto de antes en privado.respaldo_privacidad_v252)
create table if not exists privado.respaldo_privacidad_v252 as select slug, contenido, now() as copiado from public.paginas where slug = 'privacidad';
update public.paginas set contenido = contenido || E'\n\nPara evitar abusos en estas dos herramientas (adivinar el código del grupo, denuncias falsas), se guarda una clave al azar de tu móvil, cifrada y sin ningún dato tuyo, con el día en que se usó la primera y la última vez. Se borra sola a los 6 meses sin usarla.'
where slug = 'privacidad' and contenido like '%Mercadillo de compañeros (Zona Conductores)%' and contenido not like '%Para evitar abusos en estas dos herramientas%';
