DROP POLICY "hojas lectura" ON public.hojas_ruta;
CREATE POLICY "hojas lectura" ON public.hojas_ruta FOR SELECT TO authenticated
  USING (public.es_coord() OR chofer_id = public.mi_personal_id()
    OR (public.has_role(auth.uid(), 'guia') AND public.ve_fecha(fecha_id)));