-- v260 (Lorena, 2/12/2026, «Si» en el chat de Lorena-web; «Si es tuyo»): editar un anuncio ya publicado.
-- Solo el móvil que lo puso (mismo token que «Borrar mi anuncio») y solo si se ve en la web (activo). El padre ya edita
-- los textos desde el panel (RLS solo admin). Mismas comprobaciones que al publicar. El WhatsApp se queda igual si llega
-- vacío. No cuenta para los topes de anuncios. Función nueva: no cambia ninguna de antes.

create or replace function public.mercadillo_editar(p_id bigint, p_token text, p_tipo text, p_titulo text, p_texto text, p_precio numeric, p_lugar text, p_telefono text, p_fotos jsonb)
 returns json language plpgsql security definer set search_path to 'public' as $function$
declare h text; t text; tx text; lu text; te text; f jsonb; n int;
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
  if te is not null and te !~ '^\+?[0-9]{8,15}$' then return json_build_object('error', 'telefono'); end if;
  if p_precio is not null and (p_precio < 0 or p_precio > 1000000) then return json_build_object('error', 'precio'); end if;
  f := coalesce(p_fotos, '[]'::jsonb);
  if jsonb_typeof(f) <> 'array' or jsonb_array_length(f) > 3 then return json_build_object('error', 'fotos'); end if;
  if exists (select 1 from jsonb_array_elements_text(f) x where x !~ '^a/[a-f0-9]{32}\.jpg$') then return json_build_object('error', 'fotos'); end if;
  h := public.companeros_huella(p_token);
  update public.mercadillo_anuncios set tipo = p_tipo, titulo = t, texto = tx,
    precio = case when p_tipo = 'vendo' then round(p_precio, 2) end, lugar = lu, fotos = f,
    telefono = coalesce(te, telefono), actualizado = now()
  where id = p_id and huella = h and estado = 'activo' and caduca > now();
  get diagnostics n = row_count;
  return case when n = 1 then json_build_object('ok', true) else json_build_object('error', 'no_es_tuyo') end;
end $function$;

revoke all on function public.mercadillo_editar(bigint, text, text, text, text, numeric, text, text, jsonb) from public;
grant execute on function public.mercadillo_editar(bigint, text, text, text, text, numeric, text, text, jsonb) to anon, authenticated;
