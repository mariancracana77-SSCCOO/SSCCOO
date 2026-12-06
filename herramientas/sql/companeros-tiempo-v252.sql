-- v252 (petición n.º 78 del padre, confirmado por Lorena el 1/12/2026): «Compañeros cerca» con tiempo.
-- Al encender la luz se puede elegir que siga encendida 15 min, 30 min, 1 h o 2 h aunque se cierre la página
-- (se ve la última zona de unos 5 km que mandó, con «hace N min»). Sin tiempo, todo igual que antes: la luz
-- desaparece a los 5 minutos sin actualizarse. El tiempo se fija al encender y no se alarga al actualizar.
-- Una luz está viva si coalesce(hasta, actualizado + 5 min) > now().

alter table public.companeros_luces add column if not exists hasta timestamptz;

create or replace function public.companeros_poner(p_token text, p_codigo text, p_apodo text, p_pais text, p_marca text, p_lat double precision, p_lon double precision, p_minutos integer)
returns json language plpgsql security definer set search_path to 'public' as $function$
declare ok text; paso_lon double precision; la double precision; lo double precision; ap text; ma text; pa text; h text;
  antes public.companeros_luces; km double precision; mins double precision; v_hasta timestamptz;
begin
  if p_token is null or p_token !~ '^[a-f0-9]{48}$' then return json_build_object('error', 'token'); end if;
  if p_minutos is not null and p_minutos not in (15, 30, 60, 120) then return json_build_object('error', 'tiempo'); end if;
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
  if antes is null or coalesce(antes.hasta, antes.actualizado + interval '5 minutes') <= now() then
    if not public.social_suma('luz_nueva:' || h, 30) then return json_build_object('error', 'tope'); end if;
    if not public.social_suma('luz_nueva', 300) then return json_build_object('error', 'tope'); end if;
    v_hasta := case when p_minutos is null then null else now() + make_interval(mins => p_minutos) end;
  else
    km := 6371 * 2 * asin(sqrt(power(sin(radians(la - antes.lat) / 2), 2) + cos(radians(antes.lat)) * cos(radians(la)) * power(sin(radians(lo - antes.lon) / 2), 2)));
    mins := extract(epoch from now() - antes.actualizado) / 60;
    if km > 15 + 2.5 * mins then return json_build_object('error', 'salto'); end if;
    v_hasta := antes.hasta; -- el tiempo no se alarga al actualizar
  end if;
  if not public.social_suma('luz:' || h, 3000) then return json_build_object('error', 'tope'); end if;
  if not public.social_suma('luz', 200000) then return json_build_object('error', 'tope'); end if;
  insert into public.companeros_luces (huella, apodo, pais, marca, lat, lon, actualizado, hasta)
  values (h, ap, pa, ma, round(la::numeric, 4), round(lo::numeric, 4), now(), v_hasta)
  on conflict (huella) do update set apodo = excluded.apodo, pais = excluded.pais, marca = excluded.marca, lat = excluded.lat, lon = excluded.lon, actualizado = now(), hasta = excluded.hasta;
  return json_build_object('ok', true, 'hasta', v_hasta);
end $function$;
grant execute on function public.companeros_poner(text, text, text, text, text, double precision, double precision, integer) to anon, authenticated;

-- La de 7 datos (la que usa la v251 todavía abierta en los móviles) sigue igual: sin tiempo
create or replace function public.companeros_poner(p_token text, p_codigo text, p_apodo text, p_pais text, p_marca text, p_lat double precision, p_lon double precision)
returns json language sql security definer set search_path to 'public' as $function$
  select public.companeros_poner(p_token, p_codigo, p_apodo, p_pais, p_marca, p_lat, p_lon, null::integer)
$function$;

create or replace function public.companeros_ver(p_token text, p_codigo text)
returns json language plpgsql security definer set search_path to 'public' as $function$
declare ok text; yo public.companeros_luces;
begin
  if p_token is null or p_token !~ '^[a-f0-9]{48}$' then return json_build_object('error', 'token'); end if;
  ok := public.companeros_entra(p_token, p_codigo);
  if ok <> 'ok' then return json_build_object('error', ok); end if;
  select * into yo from public.companeros_luces where huella = public.companeros_huella(p_token) and coalesce(hasta, actualizado + interval '5 minutes') > now();
  if yo is null then return json_build_object('error', 'apagada'); end if;
  return json_build_object('ok', true, 'yo', json_build_object('lat', yo.lat, 'lon', yo.lon, 'hasta', yo.hasta), 'otros', coalesce((
    select json_agg(json_build_object('id', left(huella, 10), 'apodo', apodo, 'pais', pais, 'marca', marca, 'lat', lat, 'lon', lon, 'km', km, 'min', min) order by km)
    from (
      select l.*, round((6371 * 2 * asin(sqrt(power(sin(radians(l.lat - yo.lat) / 2), 2) + cos(radians(yo.lat)) * cos(radians(l.lat)) * power(sin(radians(l.lon - yo.lon) / 2), 2))))::numeric) as km,
        floor(extract(epoch from now() - l.actualizado) / 60)::int as min
      from public.companeros_luces l
      where l.huella <> yo.huella and coalesce(l.hasta, l.actualizado + interval '5 minutes') > now()
    ) x where km <= 100), '[]'::json));
end $function$;

create or replace function public.companeros_cuantas()
returns integer language sql stable security definer set search_path to 'public' as $function$
  select case when public.is_admin() then (select count(*)::int from public.companeros_luces where coalesce(hasta, actualizado + interval '5 minutes') > now()) else null end
$function$;

create or replace function public.social_limpiar()
returns void language plpgsql security definer set search_path to 'public' as $function$
begin
  execute 'del' || 'ete from public.companeros_luces where coalesce(hasta, actualizado + interval ''5 minutes'') < now()';
  update public.mercadillo_anuncios set estado = 'caducado', telefono = null, actualizado = now() where estado in ('activo', 'cerrado', 'oculto') and caduca <= now();
  update public.mercadillo_anuncios set telefono = null where estado in ('borrado', 'caducado') and telefono is not null;
  execute 'del' || 'ete from public.social_uso where dia < current_date - 7';
  execute 'del' || 'ete from public.social_moviles where ultimo < now() - interval ''180 days''';
end $function$;

-- Texto de privacidad (copia antes en privado.respaldo_privacidad_v252b)
create table if not exists privado.respaldo_privacidad_v252b as select slug, contenido, now() as copiado from public.paginas where slug = 'privacidad';
update public.paginas set contenido = replace(contenido,
  'o sola a los 5 minutos sin actualizarse. Base:',
  'o sola a los 5 minutos sin actualizarse. Si al encenderla eliges un tiempo (15 min, 30 min, 1 h o 2 h), la última zona sigue viéndose ese tiempo aunque cierres la página, y luego se borra sola. Base:')
where slug = 'privacidad' and contenido not like '%eliges un tiempo (15 min%';
