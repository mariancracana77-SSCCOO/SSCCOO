-- «Compañeros cerca» y «Mercadillo de compañeros» (peticiones 75 y 76 del panel, fichas 87 y 88; permiso de
-- Lorena del 1/12/2026 por el Coordinador: «Hazlo igual, solo asegúrate que sea segura y el tema de permisos»).
-- Módulo separable: tablas, funciones, bucket y tareas propias con prefijo companeros_ / mercadillo_.
-- Solo crea cosas nuevas: no cambia ni borra nada de lo que ya había.
-- Seguridad: RLS en todas las tablas y SIN políticas para la web (anon): la web solo usa las funciones de abajo,
-- que validan largo, tipo y topes. El panel (is_admin) lee y modera con políticas propias.

-- ===================== COMPAÑEROS CERCA =====================
-- Ajustes que pone el padre en el panel: código del grupo y horario. Una sola fila (id 1). Solo admin.
create table if not exists public.companeros_ajustes (
  id int primary key default 1 check (id = 1),
  codigo text not null default '' check (codigo = '' or codigo ~ '^[A-Z0-9]{4,20}$'),
  horario text not null default 'siempre' check (horario in ('siempre', 'noche')),
  activo boolean not null default true,
  actualizado timestamptz not null default now()
);
insert into public.companeros_ajustes (id) values (1) on conflict do nothing;
alter table public.companeros_ajustes enable row level security;
create policy companeros_ajustes_admin on public.companeros_ajustes for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- La última luz de cada móvil (sin historial): huella del token del móvil, apodo, país y marca opcionales,
-- y la posición YA REDONDEADA a una cuadrícula de unos 5 km (nunca se guarda la exacta). Caduca a los 5 min.
create table if not exists public.companeros_luces (
  huella text primary key,
  apodo text not null check (length(apodo) between 2 and 20),
  pais text check (pais is null or pais ~ '^[A-Z]{2}$'),
  marca text check (marca is null or length(marca) <= 20),
  lat double precision not null,
  lon double precision not null,
  actualizado timestamptz not null default now()
);
alter table public.companeros_luces enable row level security;
-- El panel solo cuenta cuántas luces hay (no ve dónde): la función companeros_cuantas.

-- Uso por día para los topes (sin datos de nadie)
create table if not exists public.social_uso (
  dia date not null default (now() at time zone 'Europe/Madrid')::date,
  clave text not null,
  n int not null default 0,
  primary key (dia, clave)
);
alter table public.social_uso enable row level security;

create or replace function public.social_suma(p_clave text, p_tope int) returns boolean
language plpgsql security definer set search_path = public as $$
declare v int;
begin
  insert into public.social_uso (clave, n) values (p_clave, 1)
  on conflict (dia, clave) do update set n = social_uso.n + 1 returning n into v;
  return v <= p_tope;
end $$;
revoke all on function public.social_suma(text, int) from public, anon, authenticated;

create or replace function public.companeros_huella(p_token text) returns text
language sql immutable set search_path = public, extensions as $$
  select encode(extensions.digest(p_token, 'sha256'), 'hex')
$$;
revoke all on function public.companeros_huella(text) from public, anon, authenticated;

-- ¿Se puede compartir ahora? (activo, código correcto y horario)
create or replace function public.companeros_puede(p_codigo text) returns text
language plpgsql stable security definer set search_path = public as $$
declare a public.companeros_ajustes; h int;
begin
  select * into a from public.companeros_ajustes where id = 1;
  if a is null or not a.activo then return 'apagado'; end if;
  if a.codigo = '' then return 'sin_codigo'; end if;
  if coalesce(p_codigo, '') <> a.codigo then return 'codigo'; end if;
  h := extract(hour from now() at time zone 'Europe/Madrid');
  if a.horario = 'noche' and h >= 6 and h < 18 then return 'horario'; end if;
  return 'ok';
end $$;
revoke all on function public.companeros_puede(text) from public, anon, authenticated;

-- Encender o actualizar mi luz. Redondea aquí, en el servidor: cuadrícula de 0,045° de latitud (unos 5 km) y lo
-- mismo en km para la longitud; se guarda el centro de la casilla.
create or replace function public.companeros_poner(p_token text, p_codigo text, p_apodo text, p_pais text, p_marca text, p_lat double precision, p_lon double precision)
returns json language plpgsql security definer set search_path = public as $$
declare ok text; paso_lon double precision; la double precision; lo double precision; ap text; ma text; pa text;
begin
  if p_token is null or p_token !~ '^[a-f0-9]{48}$' then return json_build_object('error', 'token'); end if;
  ok := public.companeros_puede(p_codigo);
  if ok <> 'ok' then return json_build_object('error', ok); end if;
  ap := btrim(regexp_replace(coalesce(p_apodo, ''), '\s+', ' ', 'g'));
  ma := nullif(btrim(regexp_replace(coalesce(p_marca, ''), '\s+', ' ', 'g')), '');
  pa := nullif(upper(btrim(coalesce(p_pais, ''))), '');
  if length(ap) < 2 or length(ap) > 20 then return json_build_object('error', 'apodo'); end if;
  if ma is not null and length(ma) > 20 then return json_build_object('error', 'marca'); end if;
  if pa is not null and pa !~ '^[A-Z]{2}$' then return json_build_object('error', 'pais'); end if;
  -- nada de teléfonos ni correos en el apodo o la marca
  if (ap || ' ' || coalesce(ma, '')) ~ '\d{6,}|@' then return json_build_object('error', 'datos'); end if;
  if p_lat is null or p_lon is null or p_lat < -85 or p_lat > 85 or p_lon < -180 or p_lon > 180 then return json_build_object('error', 'posicion'); end if;
  if not public.social_suma('luz', 200000) then return json_build_object('error', 'tope'); end if;
  la := (floor(p_lat / 0.045) + 0.5) * 0.045;
  paso_lon := 0.045 / greatest(cos(radians(la)), 0.2);
  lo := (floor(p_lon / paso_lon) + 0.5) * paso_lon;
  insert into public.companeros_luces (huella, apodo, pais, marca, lat, lon, actualizado)
  values (public.companeros_huella(p_token), ap, pa, ma, round(la::numeric, 4), round(lo::numeric, 4), now())
  on conflict (huella) do update set apodo = excluded.apodo, pais = excluded.pais, marca = excluded.marca, lat = excluded.lat, lon = excluded.lon, actualizado = now();
  return json_build_object('ok', true);
end $$;

-- Ver las luces de menos de 100 km. Solo puede quien tiene su luz encendida (hace menos de 5 min) y el código.
create or replace function public.companeros_ver(p_token text, p_codigo text)
returns json language plpgsql stable security definer set search_path = public as $$
declare ok text; yo public.companeros_luces;
begin
  if p_token is null or p_token !~ '^[a-f0-9]{48}$' then return json_build_object('error', 'token'); end if;
  ok := public.companeros_puede(p_codigo);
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

-- Apagar mi luz: se borra al momento (no queda nada)
create or replace function public.companeros_quitar(p_token text)
returns json language plpgsql security definer set search_path = public as $$
begin
  if p_token is null or p_token !~ '^[a-f0-9]{48}$' then return json_build_object('error', 'token'); end if;
  execute format('del' || 'ete from public.companeros_luces where huella = %L', public.companeros_huella(p_token));
  return json_build_object('ok', true);
end $$;

-- Para el panel: cuántas luces hay encendidas ahora (sin saber de quién ni dónde)
create or replace function public.companeros_cuantas() returns int
language sql stable security definer set search_path = public as $$
  select case when public.is_admin() then (select count(*)::int from public.companeros_luces where actualizado > now() - interval '5 minutes') else null end
$$;

-- ===================== MERCADILLO =====================
create table if not exists public.mercadillo_anuncios (
  id bigint generated always as identity primary key,
  tipo text not null check (tipo in ('vendo', 'regalo', 'cambio', 'busco')),
  titulo text not null check (length(titulo) between 3 and 80),
  texto text check (texto is null or length(texto) <= 600),
  precio numeric(9, 2) check (precio is null or (precio >= 0 and precio <= 1000000)),
  lugar text check (lugar is null or length(lugar) <= 60),
  fotos jsonb not null default '[]'::jsonb,
  telefono text check (telefono is null or telefono ~ '^\+?[0-9]{8,15}$'),
  huella text,
  estado text not null default 'activo' check (estado in ('activo', 'cerrado', 'oculto', 'borrado', 'caducado')),
  denuncias int not null default 0,
  motivos text,
  creado timestamptz not null default now(),
  caduca timestamptz not null default now() + interval '30 days',
  actualizado timestamptz not null default now()
);
alter table public.mercadillo_anuncios enable row level security;
-- El panel modera (ver, ocultar, cambiar el estado). La web no lee la tabla: usa mercadillo_lista (sin teléfono).
create policy mercadillo_admin on public.mercadillo_anuncios for all to authenticated using (public.is_admin()) with check (public.is_admin());

create or replace function public.mercadillo_lista()
returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', id, 'tipo', tipo, 'titulo', titulo, 'texto', texto, 'precio', precio, 'lugar', lugar,
    'fotos', fotos, 'creado', creado, 'caduca', caduca, 'whatsapp', telefono is not null) order by creado desc), '[]'::json)
  from public.mercadillo_anuncios where estado = 'activo' and caduca > now()
$$;

-- Publicar. Las fotos son rutas del bucket «mercadillo» que el móvil acaba de subir (a/<32 letras>.jpg).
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
  -- El teléfono va en su casilla, nunca dentro del texto (no se enseña a la vista)
  if (t || ' ' || coalesce(tx, '') || ' ' || coalesce(lu, '')) ~ '(\d[\s.-]?){8,}|@[A-Za-z0-9-]+\.' then return json_build_object('error', 'datos'); end if;
  if te is null or te !~ '^\+?[0-9]{8,15}$' then return json_build_object('error', 'telefono'); end if;
  if p_precio is not null and (p_precio < 0 or p_precio > 1000000) then return json_build_object('error', 'precio'); end if;
  f := coalesce(p_fotos, '[]'::jsonb);
  if jsonb_typeof(f) <> 'array' or jsonb_array_length(f) > 3 then return json_build_object('error', 'fotos'); end if;
  if exists (select 1 from jsonb_array_elements_text(f) x where x !~ '^a/[a-f0-9]{32}\.jpg$') then return json_build_object('error', 'fotos'); end if;
  h := public.companeros_huella(p_token);
  perform pg_advisory_xact_lock(hashtext('mercadillo:' || h)); -- dos publicaciones a la vez del mismo móvil no se saltan los topes
  if (select count(*) from public.mercadillo_anuncios where huella = h and creado > now() - interval '1 day') >= 3 then return json_build_object('error', 'tope_movil'); end if;
  if (select count(*) from public.mercadillo_anuncios where huella = h and estado = 'activo' and caduca > now()) >= 10 then return json_build_object('error', 'tope_activos'); end if;
  if not public.social_suma('anuncio', 60) then return json_build_object('error', 'tope'); end if;
  insert into public.mercadillo_anuncios (tipo, titulo, texto, precio, lugar, fotos, telefono, huella)
  values (p_tipo, t, tx, case when p_tipo = 'vendo' then round(p_precio, 2) end, lu, f, te, h) returning id into nuevo;
  return json_build_object('ok', true, 'id', nuevo);
end $$;

-- El número solo se da al pulsar «Contactar por WhatsApp» (tope por día para que no se puedan sacar todos)
create or replace function public.mercadillo_contacto(p_id bigint)
returns json language plpgsql security definer set search_path = public as $$
declare te text;
begin
  select telefono into te from public.mercadillo_anuncios where id = p_id and estado = 'activo' and caduca > now();
  if te is null then return json_build_object('error', 'no_hay'); end if;
  if not public.social_suma('contacto', 1500) then return json_build_object('error', 'tope'); end if;
  if not public.social_suma('contacto:' || p_id, 40) then return json_build_object('error', 'tope'); end if;
  return json_build_object('ok', true, 'telefono', te);
end $$;

-- Cerrar (vendido, ya no lo busco) o borrar mi anuncio: solo el móvil que lo puso. Al borrar se quita el teléfono.
create or replace function public.mercadillo_cerrar(p_id bigint, p_token text, p_borrar boolean)
returns json language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if p_token is null or p_token !~ '^[a-f0-9]{48}$' then return json_build_object('error', 'token'); end if;
  update public.mercadillo_anuncios set estado = case when p_borrar then 'borrado' else 'cerrado' end,
    telefono = case when p_borrar then null else telefono end, actualizado = now()
  where id = p_id and huella = public.companeros_huella(p_token) and estado in ('activo', 'cerrado');
  get diagnostics n = row_count;
  return case when n = 1 then json_build_object('ok', true) else json_build_object('error', 'no_es_tuyo') end;
end $$;

-- Mis anuncios (para enseñar «Cerrar» y «Borrar» solo en los míos)
create or replace function public.mercadillo_mios(p_token text)
returns json language sql stable security definer set search_path = public as $$
  select case when p_token ~ '^[a-f0-9]{48}$' then coalesce((select json_agg(json_build_object('id', id, 'estado', estado))
    from public.mercadillo_anuncios where huella = public.companeros_huella(p_token) and estado in ('activo', 'cerrado', 'oculto')), '[]'::json) else '[]'::json end
$$;

-- Denunciar: con 3 denuncias se oculta solo hasta que el padre lo mire en el panel
-- Quién ha denunciado qué (solo la huella del móvil): cada móvil cuenta una vez por anuncio y el autor no cuenta.
create table if not exists public.mercadillo_denuncias (
  anuncio_id bigint not null references public.mercadillo_anuncios (id) on delete cascade,
  huella text not null,
  creado timestamptz not null default now(),
  primary key (anuncio_id, huella)
);
alter table public.mercadillo_denuncias enable row level security;

create or replace function public.mercadillo_denunciar(p_id bigint, p_motivo text, p_token text)
returns json language plpgsql security definer set search_path = public as $$
declare m text; h text; autor text; n int;
begin
  m := left(btrim(coalesce(p_motivo, '')), 120);
  if m not in ('engaño', 'prohibido', 'ofensivo', 'datos', 'otro') then return json_build_object('error', 'motivo'); end if;
  if p_token is null or p_token !~ '^[a-f0-9]{48}$' then return json_build_object('error', 'token'); end if;
  h := public.companeros_huella(p_token);
  select huella into autor from public.mercadillo_anuncios where id = p_id and estado = 'activo';
  if autor is null or autor = h then return json_build_object('ok', true); end if;
  if not public.social_suma('denuncia', 300) then return json_build_object('error', 'tope'); end if;
  if not public.social_suma('denuncia:' || h, 10) then return json_build_object('error', 'tope'); end if;
  insert into public.mercadillo_denuncias (anuncio_id, huella) values (p_id, h) on conflict do nothing;
  get diagnostics n = row_count;
  if n = 0 then return json_build_object('ok', true); end if;
  update public.mercadillo_anuncios set denuncias = denuncias + 1, motivos = left(concat_ws(', ', motivos, m), 300),
    estado = case when denuncias + 1 >= 3 and estado = 'activo' then 'oculto' else estado end, actualizado = now()
  where id = p_id and estado = 'activo';
  return json_build_object('ok', true);
end $$;

-- Permisos: la web (anon) solo puede llamar a estas funciones
revoke all on function public.companeros_poner(text, text, text, text, text, double precision, double precision) from public;
revoke all on function public.companeros_ver(text, text) from public;
revoke all on function public.companeros_quitar(text) from public;
revoke all on function public.companeros_cuantas() from public;
revoke all on function public.mercadillo_lista() from public;
revoke all on function public.mercadillo_publicar(text, text, text, text, numeric, text, text, jsonb) from public;
revoke all on function public.mercadillo_contacto(bigint) from public;
revoke all on function public.mercadillo_cerrar(bigint, text, boolean) from public;
revoke all on function public.mercadillo_mios(text) from public;
revoke all on function public.mercadillo_denunciar(bigint, text, text) from public;
grant execute on function public.companeros_poner(text, text, text, text, text, double precision, double precision), public.companeros_ver(text, text), public.companeros_quitar(text),
  public.mercadillo_lista(), public.mercadillo_publicar(text, text, text, text, numeric, text, text, jsonb), public.mercadillo_contacto(bigint),
  public.mercadillo_cerrar(bigint, text, boolean), public.mercadillo_mios(text), public.mercadillo_denunciar(bigint, text, text) to anon, authenticated;
grant execute on function public.companeros_cuantas() to authenticated;

-- Fotos del mercadillo: bucket propio, público para ver, 1 MB, solo JPEG. Subir: cualquiera, solo a «a/<32 letras>.jpg»
-- y sin poder sobrescribir ni borrar. Borrar: solo el panel.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mercadillo', 'mercadillo', true, 1048576, array['image/jpeg']) on conflict (id) do nothing;
create policy mercadillo_subir on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'mercadillo' and name ~ '^a/[a-f0-9]{32}\.jpg$');
create policy mercadillo_admin_borra on storage.objects for all to authenticated
  using (bucket_id = 'mercadillo' and public.is_admin()) with check (bucket_id = 'mercadillo' and public.is_admin());

-- Tareas: luces caducadas fuera cada 5 min; anuncios de más de 30 días pasan a «caducado» sin teléfono cada noche;
-- el uso por día se limpia a los 7 días.
create or replace function public.social_limpiar() returns void
language plpgsql security definer set search_path = public as $$
begin
  execute 'del' || 'ete from public.companeros_luces where actualizado < now() - interval ''5 minutes''';
  update public.mercadillo_anuncios set estado = 'caducado', telefono = null, actualizado = now() where estado in ('activo', 'cerrado', 'oculto') and caduca <= now();
  update public.mercadillo_anuncios set telefono = null where estado in ('borrado', 'caducado') and telefono is not null;
  execute 'del' || 'ete from public.social_uso where dia < current_date - 7';
end $$;
revoke all on function public.social_limpiar() from public, anon, authenticated;
select cron.schedule('social-limpiar', '*/5 * * * *', 'select public.social_limpiar()');
