-- v257 (Lorena, 2/12/2026, «Si» en el chat de Lorena-web): el padre elige en el panel cuántos anuncios puede poner cada
-- móvil; él (sesión del panel, is_admin()) no tiene límite. Al borrar un anuncio, ese hueco del día se recupera.
-- Copia de antes: privado.respaldo_funciones id 35 (mercadillo_publicar) y privado.respaldo_v257_companeros_ajustes.

create table if not exists privado.respaldo_v257_companeros_ajustes as select * from public.companeros_ajustes;

-- null = sin límite
alter table public.companeros_ajustes
  add column if not exists mer_tope_dia integer default 3 check (mer_tope_dia is null or mer_tope_dia between 1 and 1000),
  add column if not exists mer_tope_activos integer default 10 check (mer_tope_activos is null or mer_tope_activos between 1 and 1000);

-- Cuántos lleva y cuántos le quedan a este móvil (la web lo enseña encima de «Poner un anuncio»)
create or replace function public.mercadillo_cupo(p_token text)
returns json language plpgsql stable security definer set search_path = public as $$
declare h text; td int; ta int; nd int := 0; na int := 0;
begin
  select mer_tope_dia, mer_tope_activos into td, ta from public.companeros_ajustes where id = 1;
  if not found then td := 3; ta := 10; end if;
  if public.is_admin() then return json_build_object('admin', true); end if;
  if p_token is not null and p_token ~ '^[a-f0-9]{48}$' then
    h := public.companeros_huella(p_token);
    select count(*) into nd from public.mercadillo_anuncios where huella = h and creado > now() - interval '1 day' and estado <> 'borrado';
    select count(*) into na from public.mercadillo_anuncios where huella = h and estado = 'activo' and caduca > now();
  end if;
  return json_build_object('admin', false, 'tope_dia', td, 'hoy', nd, 'tope_activos', ta, 'activos', na);
end $$;

create or replace function public.mercadillo_publicar(p_token text, p_tipo text, p_titulo text, p_texto text, p_precio numeric, p_lugar text, p_telefono text, p_fotos jsonb)
 returns json language plpgsql security definer set search_path to 'public' as $function$
declare h text; t text; tx text; lu text; te text; nuevo bigint; f jsonb; adm boolean; td int; ta int;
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
  adm := public.is_admin();
  perform pg_advisory_xact_lock(hashtext('mercadillo:' || h));
  if not adm then
    select mer_tope_dia, mer_tope_activos into td, ta from public.companeros_ajustes where id = 1;
    if not found then td := 3; ta := 10; end if;
    -- los borrados no cuentan: si alguien se equivoca y lo borra, recupera ese hueco
    if td is not null and (select count(*) from public.mercadillo_anuncios where huella = h and creado > now() - interval '1 day' and estado <> 'borrado') >= td then return json_build_object('error', 'tope_movil', 'tope', td); end if;
    if ta is not null and (select count(*) from public.mercadillo_anuncios where huella = h and estado = 'activo' and caduca > now()) >= ta then return json_build_object('error', 'tope_activos', 'tope', ta); end if;
    -- tope general entre todos (contra abusos; cuenta también lo borrado)
    if not public.social_suma('anuncio', 60) then return json_build_object('error', 'tope'); end if;
  end if;
  perform public.social_movil(h);
  insert into public.mercadillo_anuncios (tipo, titulo, texto, precio, lugar, fotos, telefono, huella)
  values (p_tipo, t, tx, case when p_tipo = 'vendo' then round(p_precio, 2) end, lu, f, te, h) returning id into nuevo;
  return json_build_object('ok', true, 'id', nuevo);
end $function$;

revoke all on function public.mercadillo_cupo(text) from public;
grant execute on function public.mercadillo_cupo(text) to anon, authenticated;
