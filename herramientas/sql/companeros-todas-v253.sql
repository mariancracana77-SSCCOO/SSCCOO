-- v253 (lo pidió Lorena, 1/12/2026: «que se pueda ver todas las luces da igual la distancia»): companeros_ver ya no
-- corta a 100 km. Se ven todas las luces encendidas del mismo código, ordenadas por distancia, como mucho 500.
-- Lo demás igual: zona de unos 5 km, solo con la luz encendida y el código, caducidad de 5 min (o el tiempo elegido).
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
      order by km limit 500
    ) x), '[]'::json));
end $function$;
