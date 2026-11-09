CREATE OR REPLACE FUNCTION public.publicar_rutas(p_fecha uuid, p_hojas jsonb, p_clave text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE prev jsonb; h jsonb; v record; fe record; v_pers int; v_kg numeric; v_ripio boolean; v_res uuid[]; v_paq uuid[];
BEGIN
  IF NOT public.es_coord() THEN RAISE EXCEPTION 'Solo coordinación publica rutas'; END IF;
  prev := public._op_previa(p_clave); IF prev IS NOT NULL THEN RETURN prev; END IF;
  SELECT fx.id, fx.fecha, fx.estado, s.exige_4x4, s.punto_inicio INTO fe FROM public.fechas fx JOIN public.salidas s ON s.id = fx.salida_id WHERE fx.id = p_fecha FOR UPDATE OF fx;
  IF NOT FOUND THEN RAISE EXCEPTION 'Fecha inexistente'; END IF;
  IF fe.estado IN ('Suspendida','Realizada','En curso') THEN RAISE EXCEPTION 'No se puede publicar una fecha %', fe.estado; END IF;
  IF jsonb_array_length(p_hojas) = 0 THEN RAISE EXCEPTION 'No hay hojas de ruta para publicar'; END IF;
  DELETE FROM public.hojas_ruta WHERE fecha_id = p_fecha AND cerrada = false;
  FOR h IN SELECT * FROM jsonb_array_elements(p_hojas) LOOP
    SELECT * INTO v FROM public.vehiculos WHERE id = (h->>'vehiculo_id')::uuid;
    IF NOT FOUND THEN RAISE EXCEPTION 'Vehículo inexistente'; END IF;
    IF v.service_fecha = fe.fecha THEN RAISE EXCEPTION '% está en service ese día', v.nombre; END IF;
    IF v.km_ultimo_service >= 10000 THEN RAISE EXCEPTION '% superó 10.000 km sin service', v.nombre; END IF;
    SELECT array_agg(DISTINCT x::uuid) INTO v_res FROM jsonb_array_elements(h->'paradas_ordenadas') p, jsonb_array_elements_text(COALESCE(p->'reserva_ids','[]')) x;
    SELECT array_agg(DISTINCT x::uuid) INTO v_paq FROM jsonb_array_elements(h->'paradas_ordenadas') p, jsonb_array_elements_text(COALESCE(p->'paquete_ids','[]')) x;
    SELECT COALESCE(sum(lugares),0) INTO v_pers FROM public.reservas WHERE id = ANY(COALESCE(v_res,'{}')) AND fecha_id = p_fecha;
    v_pers := v_pers + jsonb_array_length(COALESCE(h->'guia_ids','[]'));
    IF v_pers > v.asientos THEN RAISE EXCEPTION '% excede asientos (% de %)', v.nombre, v_pers, v.asientos; END IF;
    SELECT v_pers * 10 + COALESCE(sum(kg_unitario * cantidad),0) INTO v_kg FROM public.paquetes WHERE id = ANY(COALESCE(v_paq,'{}'));
    IF v_kg > v.carga_max THEN RAISE EXCEPTION '% excede la carga (% de % kg)', v.nombre, v_kg, v.carga_max; END IF;
    v_ripio := fe.exige_4x4 OR EXISTS (SELECT 1 FROM public.zonas z WHERE z.ripio AND (z.nombre = fe.punto_inicio OR z.nombre IN (SELECT p->>'zona' FROM jsonb_array_elements(h->'paradas_ordenadas') p)));
    IF v_ripio AND NOT v.es_4x4 THEN RAISE EXCEPTION 'No entra por el ripio, elegí una 4x4 (% no es 4x4)', v.nombre; END IF;
    INSERT INTO public.hojas_ruta (fecha_id, vehiculo_id, chofer_id, guia_ids, conductor_guia, paradas_ordenadas, hora_salida_base, km_total, minutos_volante)
    VALUES (p_fecha, v.id, NULLIF(h->>'chofer_id','')::uuid,
      ARRAY(SELECT jsonb_array_elements_text(COALESCE(h->'guia_ids','[]'))::uuid),
      COALESCE((h->>'conductor_guia')::boolean, false), h->'paradas_ordenadas', (h->>'hora_salida_base')::time,
      COALESCE((h->>'km_total')::numeric, 0), COALESCE((h->>'minutos_volante')::int, 0));
  END LOOP;
  UPDATE public.fechas SET estado = 'Planificada' WHERE id = p_fecha;
  RETURN public._op_guardar(p_clave, jsonb_build_object('ok', true, 'mensaje', format('Publicadas %s hojas de ruta.', jsonb_array_length(p_hojas))));
END $$;