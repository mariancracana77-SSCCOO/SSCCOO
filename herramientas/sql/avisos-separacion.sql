-- Avisos al móvil tras la separación (Lorena-web, 06/12/2026). APLICADO el 06/12/2026 con el «sí, aplica los cambios de avisos» de Lorena: puntos 1, 2 y 3 (notificar v9). Los puntos 4 y 5, pendientes.
-- 1) La dirección de los avisos del sindicato vuelve a ser la web del sindicato (antes llevaba a derechoenruta.app).
update public.config_privada set valor = 'https://mariancracana77-ssccoo.github.io/SSCCOO/' where clave = 'web_url';

-- 2) De dónde viene cada suscripción y si quiere los avisos del sindicato.
--    Las 12 de ahora siguen recibiendo los del sindicato (sindicato = true); su origen no se sabe (queda vacío).
alter table public.push_subs add column if not exists origen text;
alter table public.push_subs add column if not exists sindicato boolean not null default true;

-- Web del sindicato: igual que antes, y además apunta de dónde viene (github | dominio | otro).
create or replace function public.suscribir_push(p_endpoint text, p_p256dh text, p_auth text)
 returns void language plpgsql security definer set search_path to '' as $f$
begin
  if p_endpoint is null or p_endpoint !~ '^https://[A-Za-z0-9.-]+(:[0-9]+)?/' or length(p_endpoint) > 1024
     or p_p256dh is null or length(p_p256dh) not between 20 and 200
     or p_auth is null or length(p_auth) not between 8 and 100 then
    raise exception 'Suscripción no válida';
  end if;
  if not exists (select 1 from public.push_subs where endpoint = p_endpoint)
     and (select count(*) from public.push_subs) >= 5000 then
    raise exception 'Límite de suscripciones alcanzado';
  end if;
  insert into public.push_subs (endpoint, p256dh, auth, origen, sindicato) values (p_endpoint, p_p256dh, p_auth, privado.sitio_peticion(), true)
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, sindicato = true,
    origen = coalesce(public.push_subs.origen, excluded.origen);
end; $f$;

-- Derecho en Ruta: solo avisos de Mis descansos, nunca comunicados del sindicato (la usa el botón «Avisos de mis descansos»).
create or replace function public.suscribir_push_descansos(p_endpoint text, p_p256dh text, p_auth text)
 returns void language plpgsql security definer set search_path to '' as $f$
begin
  if p_endpoint is null or p_endpoint !~ '^https://[A-Za-z0-9.-]+(:[0-9]+)?/' or length(p_endpoint) > 1024
     or p_p256dh is null or length(p_p256dh) not between 20 and 200
     or p_auth is null or length(p_auth) not between 8 and 100 then
    raise exception 'Suscripción no válida';
  end if;
  if not exists (select 1 from public.push_subs where endpoint = p_endpoint)
     and (select count(*) from public.push_subs) >= 5000 then
    raise exception 'Límite de suscripciones alcanzado';
  end if;
  insert into public.push_subs (endpoint, p256dh, auth, origen, sindicato) values (p_endpoint, p_p256dh, p_auth, privado.sitio_peticion(), false)
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, sindicato = false,
    origen = coalesce(public.push_subs.origen, excluded.origen);
end; $f$;
revoke all on function public.suscribir_push_descansos(text, text, text) from public;
grant execute on function public.suscribir_push_descansos(text, text, text) to anon, authenticated;

-- 3) Función «notificar» (edge function): mandar solo a las del sindicato. Dos cambios en index.ts:
--      enviarPush:  admin.from("push_subs").select("*").eq("sindicato", true)
--      modo estado: admin.from("push_subs").select("*", { count: "exact", head: true }).eq("sindicato", true)
--    Copia de la función actual guardada antes en herramientas/funciones/notificar.ts.

-- 4) Último aviso (después de 1 y 3): un aviso normal con «Avisar al móvil», como los que pone el padre en el panel.
--    Lo traduce solo «notificar» para quien tenga otro idioma. Texto propuesto (lo decide Lorena):
--    Título: «La web del sindicato sigue en su dirección de siempre»
--    Texto:  «Los avisos, el calendario, el convenio y los documentos de la Sección Sindical siguen en
--             mariancracana77-ssccoo.github.io/SSCCOO. Las herramientas de conductores (Mis descansos, Mis incentivos
--             y las demás) están ahora en la app Derecho en Ruta: derechoenruta.app. Lo que tenías apuntado no se ha
--             borrado: en esta web pulsa «Llevarme mis datos» y luego, en Derecho en Ruta, «Traer mis datos».»

-- 5) Nombre de la pestaña (Lorena dijo «vale» a «Conductores: ahora en Derecho en Ruta», según el Coordinador). Es un dato
--    del panel (Apartados), se apunta solo en el historial y el padre puede volver a cambiarlo desde el panel.
update public.apartados set titulo = 'Conductores: ahora en Derecho en Ruta', descripcion = 'Las herramientas están en derechoenruta.app'
 where slug = 'zona-conductores';
