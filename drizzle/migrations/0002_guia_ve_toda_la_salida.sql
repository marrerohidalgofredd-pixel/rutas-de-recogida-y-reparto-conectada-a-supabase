DROP POLICY "hojas lectura" ON public.hojas_ruta;
CREATE POLICY "hojas lectura" ON public.hojas_ruta FOR SELECT TO authenticated
  USING (public.es_coord() OR chofer_id = public.mi_personal_id()
    OR EXISTS (SELECT 1 FROM public.hojas_ruta h2 WHERE h2.fecha_id = hojas_ruta.fecha_id AND false)
    OR (public.has_role(auth.uid(), 'guia') AND public.ve_fecha(fecha_id)));