-- v238 (lo pidió Lorena, 28/11/2026): contar bien los móviles ahora que hay dos direcciones (github.io y derechoenruta.app).
-- NO destructiva: no borra ni cambia tablas que ya existen. Crea una tabla nueva y amplía las funciones de contar
-- con los MISMOS parámetros de siempre, así la web vieja (la que aún tengan abierta algunos móviles) sigue funcionando.
-- Sin datos personales: solo números. La dirección se saca de la cabecera «Origin» que manda el navegador
-- (github / dominio / otro); no se guarda ni IP ni nada que identifique al móvil.

-- 0) Copia antes de tocar nada (datos de las tablas de contar y las funciones de ahora)
create table if not exists privado.respaldo_v238_moviles_periodo as select * from public.moviles_periodo;
create table if not exists privado.respaldo_v238_visitas_dia as select * from public.visitas_dia;
create table if not exists privado.respaldo_v238_visitas_origen as select * from public.visitas_origen;
create table if not exists privado.respaldo_v238_funciones as
  select p.proname as nombre, pg_get_functiondef(p.oid) as definicion, now() as cuando
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname in ('contar_visita', 'contar_movil', 'contar_origen');

-- 1) Tabla nueva: lo mismo que ya se cuenta, pero separado por dirección, y el avance de la mudanza
--    tipo: visitas | dispositivos (por día) · semana | mes (móviles distintos) · app | navegador (por día)
--          llevar | traer (mudanza, por día) · dup_dia | dup_semana | dup_mes (móviles que ya estaban contados en la otra dirección)
--    periodo: 'AAAA-MM-DD' (día o lunes de la semana) o 'AAAA-MM' (mes) · sitio: github | dominio | otro
create table if not exists public.contador_sitio (
  tipo text not null check (tipo in ('visitas', 'dispositivos', 'semana', 'mes', 'app', 'navegador', 'llevar', 'traer', 'dup_dia', 'dup_semana', 'dup_mes')),
  periodo text not null check (periodo ~ '^\d{4}-\d{2}(-\d{2})?$'),
  sitio text not null check (sitio in ('github', 'dominio', 'otro')),
  n integer not null default 0,
  primary key (tipo, periodo, sitio)
);
alter table public.contador_sitio enable row level security;
create policy "admin lee contador_sitio" on public.contador_sitio for select using ((select public.is_admin()));
revoke insert, update, truncate on public.contador_sitio from anon, authenticated;

-- 2) De qué dirección viene la llamada (cabecera Origin del navegador)
create or replace function privado.sitio_peticion() returns text language plpgsql stable set search_path = '' as $$
declare o text;
begin
  begin o := lower(coalesce(current_setting('request.headers', true)::json ->> 'origin', '')); exception when others then o := ''; end;
  if o in ('https://derechoenruta.app', 'https://www.derechoenruta.app') then return 'dominio'; end if;
  if o = 'https://mariancracana77-ssccoo.github.io' then return 'github'; end if;
  return 'otro';
end; $$;
revoke all on function privado.sitio_peticion() from public, anon, authenticated;

create or replace function privado.suma_sitio(p_tipo text, p_periodo text) returns void language sql security definer set search_path = '' as $$
  insert into public.contador_sitio as c (tipo, periodo, sitio, n) values (p_tipo, p_periodo, privado.sitio_peticion(), 1)
  on conflict (tipo, periodo, sitio) do update set n = least(c.n + 1, 10000000);
$$;
revoke all on function privado.suma_sitio(text, text) from public, anon, authenticated;

-- 3) Las funciones de contar de siempre, con los mismos parámetros: hacen lo de antes y además suman por dirección
create or replace function public.contar_visita(p_nuevo boolean default false) returns void language plpgsql security definer set search_path = '' as $$
declare hoy date := (now() at time zone 'Europe/Madrid')::date;
begin
  insert into public.visitas_dia (dia, visitas, dispositivos)
  values (hoy, 1, case when p_nuevo then 1 else 0 end)
  on conflict (dia) do update set visitas = public.visitas_dia.visitas + 1,
    dispositivos = public.visitas_dia.dispositivos + case when p_nuevo then 1 else 0 end;
  perform privado.suma_sitio('visitas', to_char(hoy, 'YYYY-MM-DD'));
  if p_nuevo then perform privado.suma_sitio('dispositivos', to_char(hoy, 'YYYY-MM-DD')); end if;
end; $$;

create or replace function public.contar_movil(p_tipo text) returns void language plpgsql security definer set search_path = '' as $$
declare
  hoy date := (now() at time zone 'Europe/Madrid')::date;
  p text; q text;
begin
  if p_tipo = 'semana' then q := to_char(date_trunc('week', hoy)::date, 'YYYY-MM-DD'); p := 'S' || q;
  elsif p_tipo = 'mes' then q := to_char(hoy, 'YYYY-MM'); p := 'M' || q;
  else return; end if;
  insert into public.moviles_periodo as m (periodo, n) values (p, 1)
    on conflict (periodo) do update set n = least(m.n + 1, 10000000);
  perform privado.suma_sitio(p_tipo, q);
end; $$;

create or replace function public.contar_origen(p_origen text) returns void language plpgsql security definer set search_path = '' as $$
declare hoy date := (now() at time zone 'Europe/Madrid')::date;
begin
  if p_origen is null or p_origen not in ('app', 'navegador') then return; end if;
  insert into public.visitas_origen as v (dia, origen, n) values (hoy, p_origen, 1)
    on conflict (dia, origen) do update set n = least(v.n + 1, 10000000);
  perform privado.suma_sitio(p_origen, to_char(hoy, 'YYYY-MM-DD'));
end; $$;

-- 4) Nueva y pública: la mudanza. «llevar» en github.io, «traer» en la nueva; si el móvil ya estaba contado hoy, esta
--    semana o este mes en la otra dirección, se apunta como duplicado para restarlo del total. Tope de 2000 al día.
create or replace function public.contar_mudanza(p_tipo text, p_dia boolean default false, p_semana boolean default false, p_mes boolean default false)
returns void language plpgsql security definer set search_path = '' as $$
declare
  hoy date := (now() at time zone 'Europe/Madrid')::date;
  d text := to_char(hoy, 'YYYY-MM-DD');
begin
  if p_tipo is null or p_tipo not in ('llevar', 'traer') then return; end if;
  if coalesce((select sum(n) from public.contador_sitio where tipo in ('llevar', 'traer') and periodo = d), 0) >= 2000 then return; end if;
  perform privado.suma_sitio(p_tipo, d);
  if p_tipo = 'traer' then
    if p_dia then perform privado.suma_sitio('dup_dia', d); end if;
    if p_semana then perform privado.suma_sitio('dup_semana', to_char(date_trunc('week', hoy)::date, 'YYYY-MM-DD')); end if;
    if p_mes then perform privado.suma_sitio('dup_mes', to_char(hoy, 'YYYY-MM')); end if;
  end if;
end; $$;
revoke all on function public.contar_mudanza(text, boolean, boolean, boolean) from public;
grant execute on function public.contar_mudanza(text, boolean, boolean, boolean) to anon, authenticated;
