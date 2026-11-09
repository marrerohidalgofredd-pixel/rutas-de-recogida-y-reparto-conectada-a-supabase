ALTER TABLE public.salidas ADD COLUMN IF NOT EXISTS umbral_pocos_cupos integer NOT NULL DEFAULT 0 CHECK (umbral_pocos_cupos >= 0);
CREATE OR REPLACE FUNCTION public.refrescar_estados() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record;
BEGIN
  FOR r IN SELECT id, fecha_id, lugares FROM public.reservas WHERE estado = 'Pendiente' AND retiene_hasta < now() FOR UPDATE LOOP
    UPDATE public.reservas SET estado = 'Vencida' WHERE id = r.id;
    UPDATE public.fechas SET lugares_restantes = lugares_restantes + r.lugares,
      estado = CASE WHEN estado = 'Completa' THEN 'Abierta' ELSE estado END WHERE id = r.fecha_id;
  END LOOP;
  UPDATE public.fechas f SET estado = 'En riesgo'
  FROM public.salidas s
  WHERE s.id = f.salida_id AND f.estado = 'Abierta' AND f.fecha >= current_date AND (
    (f.lugares_restantes > 0 AND f.lugares_restantes <= s.umbral_pocos_cupos)
    OR (f.fecha - current_date <= 3
      AND (SELECT COALESCE(sum(lugares),0) FROM public.reservas x WHERE x.fecha_id = f.id AND x.estado = 'Confirmada') < s.minimo));
END $$;