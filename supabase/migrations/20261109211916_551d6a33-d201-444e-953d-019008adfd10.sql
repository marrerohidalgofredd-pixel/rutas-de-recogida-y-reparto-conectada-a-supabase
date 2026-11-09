
CREATE TYPE public.app_role AS ENUM ('caminante','chofer','guia','coordinacion');

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nombre text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL
);
CREATE TABLE public.zonas (
  nombre text PRIMARY KEY,
  ripio boolean NOT NULL DEFAULT false
);
CREATE TABLE public.salidas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre text NOT NULL,
  descripcion text NOT NULL DEFAULT '',
  duracion_dias int NOT NULL DEFAULT 1,
  duracion_horas numeric NOT NULL DEFAULT 6,
  hora_inicio time NOT NULL,
  nivel text NOT NULL CHECK (nivel IN ('Bajo','Medio','Alto')),
  cupo int NOT NULL,
  minimo int NOT NULL,
  precio numeric NOT NULL,
  punto_inicio text NOT NULL REFERENCES public.zonas(nombre),
  exige_4x4 boolean NOT NULL DEFAULT false,
  dias text[] NOT NULL DEFAULT '{}'
);
CREATE TABLE public.fechas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salida_id uuid NOT NULL REFERENCES public.salidas(id) ON DELETE CASCADE,
  fecha date NOT NULL,
  estado text NOT NULL DEFAULT 'Abierta' CHECK (estado IN ('Abierta','En riesgo','Completa','Planificada','En curso','Realizada','Suspendida')),
  lugares_restantes int NOT NULL,
  UNIQUE (salida_id, fecha)
);
CREATE TABLE public.reservas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fecha_id uuid NOT NULL REFERENCES public.fechas(id) ON DELETE CASCADE,
  caminante_id uuid,
  nombre_caminante text NOT NULL DEFAULT '',
  telefono text NOT NULL DEFAULT '',
  zona_recogida text NOT NULL REFERENCES public.zonas(nombre),
  lugares int NOT NULL CHECK (lugares > 0),
  estado text NOT NULL DEFAULT 'Pendiente' CHECK (estado IN ('Pendiente','Confirmada','Vencida','Recogida','Ausente','Completada','Cancelada','Reubicar')),
  sena numeric NOT NULL DEFAULT 0,
  saldo_favor numeric NOT NULL DEFAULT 0,
  retiene_hasta timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.vehiculos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre text NOT NULL,
  asientos int NOT NULL,
  carga_max numeric NOT NULL,
  es_4x4 boolean NOT NULL DEFAULT false,
  costo_km numeric NOT NULL,
  km_ultimo_service numeric NOT NULL DEFAULT 0,
  service_fecha date
);
CREATE TABLE public.personal (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre text NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('guia','chofer')),
  nivel text NOT NULL DEFAULT 'Bajo' CHECK (nivel IN ('Bajo','Medio','Alto')),
  conduce boolean NOT NULL DEFAULT false,
  user_id uuid UNIQUE
);
CREATE TABLE public.paquetes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fecha_id uuid REFERENCES public.fechas(id) ON DELETE CASCADE,
  tipo text NOT NULL,
  kg_unitario numeric NOT NULL,
  cantidad int NOT NULL DEFAULT 1,
  punto_entrega text NOT NULL REFERENCES public.zonas(nombre),
  costo numeric NOT NULL DEFAULT 0
);
CREATE TABLE public.distancias (
  zona_a text NOT NULL REFERENCES public.zonas(nombre),
  zona_b text NOT NULL REFERENCES public.zonas(nombre),
  minutos int NOT NULL,
  km numeric NOT NULL,
  PRIMARY KEY (zona_a, zona_b)
);
CREATE TABLE public.hojas_ruta (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fecha_id uuid NOT NULL REFERENCES public.fechas(id) ON DELETE CASCADE,
  vehiculo_id uuid NOT NULL REFERENCES public.vehiculos(id),
  chofer_id uuid REFERENCES public.personal(id),
  guia_ids uuid[] NOT NULL DEFAULT '{}',
  conductor_guia boolean NOT NULL DEFAULT false,
  paradas_ordenadas jsonb NOT NULL DEFAULT '[]',
  hora_salida_base time NOT NULL,
  km_total numeric NOT NULL DEFAULT 0,
  minutos_volante int NOT NULL DEFAULT 0,
  cerrada boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.operaciones (
  clave text PRIMARY KEY,
  resultado jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT ON public.user_roles TO authenticated;
GRANT SELECT ON public.zonas, public.salidas, public.fechas, public.distancias TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.zonas, public.salidas, public.fechas, public.distancias, public.reservas, public.vehiculos, public.personal, public.paquetes, public.hojas_ruta TO authenticated;
GRANT ALL ON public.profiles, public.user_roles, public.zonas, public.salidas, public.fechas, public.distancias, public.reservas, public.vehiculos, public.personal, public.paquetes, public.hojas_ruta, public.operaciones TO service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.zonas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salidas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fechas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reservas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehiculos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.personal ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.paquetes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.distancias ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hojas_ruta ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.operaciones ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
CREATE OR REPLACE FUNCTION public.es_coord() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(auth.uid(), 'coordinacion')
$$;
CREATE OR REPLACE FUNCTION public.es_staff() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role IN ('coordinacion','chofer','guia'))
$$;
CREATE OR REPLACE FUNCTION public.mi_personal_id() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM public.personal WHERE user_id = auth.uid()
$$;
CREATE OR REPLACE FUNCTION public.ve_fecha(_fecha uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.hojas_ruta h WHERE h.fecha_id = _fecha
    AND (h.chofer_id = public.mi_personal_id() OR public.mi_personal_id() = ANY(h.guia_ids)))
$$;

-- Políticas
CREATE POLICY "perfil propio" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid() OR public.es_staff());
CREATE POLICY "editar perfil propio" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());
CREATE POLICY "rol propio" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.es_coord());

CREATE POLICY "zonas públicas" ON public.zonas FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "zonas coord" ON public.zonas FOR ALL TO authenticated USING (public.es_coord()) WITH CHECK (public.es_coord());
CREATE POLICY "salidas públicas" ON public.salidas FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "salidas coord" ON public.salidas FOR ALL TO authenticated USING (public.es_coord()) WITH CHECK (public.es_coord());
CREATE POLICY "fechas públicas" ON public.fechas FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "fechas coord" ON public.fechas FOR ALL TO authenticated USING (public.es_coord()) WITH CHECK (public.es_coord());
CREATE POLICY "distancias públicas" ON public.distancias FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "distancias coord" ON public.distancias FOR ALL TO authenticated USING (public.es_coord()) WITH CHECK (public.es_coord());

CREATE POLICY "reservas lectura" ON public.reservas FOR SELECT TO authenticated
  USING (caminante_id = auth.uid() OR public.es_coord() OR public.ve_fecha(fecha_id));
CREATE POLICY "reservas coord" ON public.reservas FOR UPDATE TO authenticated USING (public.es_coord()) WITH CHECK (public.es_coord());

CREATE POLICY "vehiculos staff" ON public.vehiculos FOR SELECT TO authenticated USING (public.es_staff());
CREATE POLICY "vehiculos coord" ON public.vehiculos FOR ALL TO authenticated USING (public.es_coord()) WITH CHECK (public.es_coord());
CREATE POLICY "personal lectura" ON public.personal FOR SELECT TO authenticated USING (public.es_staff());
CREATE POLICY "personal coord" ON public.personal FOR ALL TO authenticated USING (public.es_coord()) WITH CHECK (public.es_coord());
CREATE POLICY "paquetes staff" ON public.paquetes FOR SELECT TO authenticated USING (public.es_staff());
CREATE POLICY "paquetes coord" ON public.paquetes FOR ALL TO authenticated USING (public.es_coord()) WITH CHECK (public.es_coord());

CREATE POLICY "hojas lectura" ON public.hojas_ruta FOR SELECT TO authenticated
  USING (public.es_coord() OR chofer_id = public.mi_personal_id() OR public.mi_personal_id() = ANY(guia_ids));

-- Alta de usuario: perfil + rol caminante
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, nombre) VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'nombre', split_part(NEW.email,'@',1)))
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'caminante') ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Estados derivados (vencimientos, en riesgo)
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
  WHERE s.id = f.salida_id AND f.estado = 'Abierta' AND f.fecha - current_date <= 3 AND f.fecha >= current_date
    AND (SELECT COALESCE(sum(lugares),0) FROM public.reservas x WHERE x.fecha_id = f.id AND x.estado = 'Confirmada') < s.minimo;
END $$;

CREATE OR REPLACE FUNCTION public._op_previa(p_clave text) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT resultado FROM public.operaciones WHERE clave = p_clave
$$;
CREATE OR REPLACE FUNCTION public._op_guardar(p_clave text, p_res jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF p_clave IS NOT NULL THEN INSERT INTO public.operaciones(clave, resultado) VALUES (p_clave, p_res) ON CONFLICT DO NOTHING; END IF;
  RETURN p_res;
END $$;

CREATE OR REPLACE FUNCTION public.crear_reserva(p_fecha uuid, p_zona text, p_lugares int, p_nombre text, p_telefono text, p_clave text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE f record; v_id uuid; prev jsonb;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Tenés que iniciar sesión para reservar'; END IF;
  prev := public._op_previa(p_clave); IF prev IS NOT NULL THEN RETURN prev; END IF;
  IF p_lugares < 1 OR p_lugares > 8 THEN RAISE EXCEPTION 'Podés reservar entre 1 y 8 lugares'; END IF;
  PERFORM public.refrescar_estados();
  SELECT * INTO f FROM public.fechas WHERE id = p_fecha FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'La fecha no existe'; END IF;
  IF f.estado NOT IN ('Abierta','En riesgo') THEN RAISE EXCEPTION 'Esta fecha no admite reservas (estado: %)', f.estado; END IF;
  IF f.lugares_restantes < p_lugares THEN RAISE EXCEPTION 'No hay cupo suficiente: quedan % lugares', f.lugares_restantes; END IF;
  INSERT INTO public.reservas (fecha_id, caminante_id, nombre_caminante, telefono, zona_recogida, lugares, estado, retiene_hasta)
  VALUES (p_fecha, auth.uid(), p_nombre, COALESCE(p_telefono,''), p_zona, p_lugares, 'Pendiente', now() + interval '24 hours')
  RETURNING id INTO v_id;
  UPDATE public.fechas SET lugares_restantes = lugares_restantes - p_lugares,
    estado = CASE WHEN lugares_restantes - p_lugares = 0 THEN 'Completa' ELSE estado END WHERE id = p_fecha;
  RETURN public._op_guardar(p_clave, jsonb_build_object('ok', true, 'reserva_id', v_id, 'mensaje', 'Reserva pendiente: tus lugares quedan retenidos 24 h hasta que registremos la seña.'));
END $$;

CREATE OR REPLACE FUNCTION public.registrar_sena(p_reserva uuid, p_monto numeric, p_clave text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record; v_total numeric; v_sena numeric; v_estado text; prev jsonb;
BEGIN
  IF NOT public.es_coord() THEN RAISE EXCEPTION 'Solo coordinación registra señas'; END IF;
  prev := public._op_previa(p_clave); IF prev IS NOT NULL THEN RETURN prev; END IF;
  PERFORM public.refrescar_estados();
  SELECT r.*, s.precio INTO r FROM public.reservas r JOIN public.fechas f ON f.id = r.fecha_id JOIN public.salidas s ON s.id = f.salida_id WHERE r.id = p_reserva FOR UPDATE OF r;
  IF NOT FOUND THEN RAISE EXCEPTION 'Reserva inexistente'; END IF;
  IF r.estado NOT IN ('Pendiente','Confirmada') THEN RAISE EXCEPTION 'No se puede registrar seña en una reserva %', r.estado; END IF;
  IF p_monto <= 0 THEN RAISE EXCEPTION 'El monto debe ser positivo'; END IF;
  v_total := r.lugares * r.precio;
  v_sena := r.sena + p_monto;
  v_estado := CASE WHEN v_sena >= round(v_total * 0.3) THEN 'Confirmada' ELSE r.estado END;
  UPDATE public.reservas SET sena = v_sena, estado = v_estado, retiene_hasta = CASE WHEN v_estado = 'Confirmada' THEN NULL ELSE retiene_hasta END WHERE id = p_reserva;
  RETURN public._op_guardar(p_clave, jsonb_build_object('ok', true, 'estado', v_estado, 'sena', v_sena, 'mensaje', CASE WHEN v_estado = 'Confirmada' THEN 'Seña registrada: reserva confirmada.' ELSE 'Seña parcial registrada; falta llegar al 30%.' END));
END $$;

CREATE OR REPLACE FUNCTION public.cancelar_reserva(p_reserva uuid, p_clave text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record; v_inicio timestamptz; v_pierde boolean; prev jsonb;
BEGIN
  prev := public._op_previa(p_clave); IF prev IS NOT NULL THEN RETURN prev; END IF;
  SELECT r.*, f.fecha, s.hora_inicio INTO r FROM public.reservas r JOIN public.fechas f ON f.id = r.fecha_id JOIN public.salidas s ON s.id = f.salida_id WHERE r.id = p_reserva FOR UPDATE OF r;
  IF NOT FOUND THEN RAISE EXCEPTION 'Reserva inexistente'; END IF;
  IF r.caminante_id IS DISTINCT FROM auth.uid() AND NOT public.es_coord() THEN RAISE EXCEPTION 'No podés cancelar esta reserva'; END IF;
  IF r.estado NOT IN ('Pendiente','Confirmada','Reubicar') THEN RAISE EXCEPTION 'La reserva ya está %', r.estado; END IF;
  v_inicio := (r.fecha + r.hora_inicio) AT TIME ZONE 'America/Argentina/Cordoba';
  v_pierde := v_inicio - now() < interval '48 hours';
  UPDATE public.reservas SET estado = 'Cancelada', saldo_favor = CASE WHEN v_pierde THEN 0 ELSE sena END WHERE id = p_reserva;
  IF r.estado <> 'Reubicar' THEN
    UPDATE public.fechas SET lugares_restantes = lugares_restantes + r.lugares,
      estado = CASE WHEN estado = 'Completa' THEN 'Abierta' ELSE estado END WHERE id = r.fecha_id;
  END IF;
  RETURN public._op_guardar(p_clave, jsonb_build_object('ok', true, 'pierde_sena', v_pierde,
    'mensaje', CASE WHEN v_pierde AND r.sena > 0 THEN 'Reserva cancelada con menos de 48 h: la seña no se devuelve.' WHEN r.sena > 0 THEN 'Reserva cancelada: la seña queda como saldo a favor.' ELSE 'Reserva cancelada.' END));
END $$;

CREATE OR REPLACE FUNCTION public.suspender_fecha(p_fecha uuid, p_clave text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE prev jsonb; n int;
BEGIN
  IF NOT public.es_coord() THEN RAISE EXCEPTION 'Solo coordinación'; END IF;
  prev := public._op_previa(p_clave); IF prev IS NOT NULL THEN RETURN prev; END IF;
  PERFORM 1 FROM public.fechas WHERE id = p_fecha FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Fecha inexistente'; END IF;
  IF EXISTS (SELECT 1 FROM public.fechas WHERE id = p_fecha AND estado IN ('Realizada','Suspendida')) THEN RAISE EXCEPTION 'La fecha ya está cerrada o suspendida'; END IF;
  DELETE FROM public.hojas_ruta WHERE fecha_id = p_fecha AND cerrada = false;
  UPDATE public.reservas SET estado = 'Reubicar', saldo_favor = sena WHERE fecha_id = p_fecha AND estado IN ('Pendiente','Confirmada');
  GET DIAGNOSTICS n = ROW_COUNT;
  UPDATE public.fechas SET estado = 'Suspendida' WHERE id = p_fecha;
  RETURN public._op_guardar(p_clave, jsonb_build_object('ok', true, 'mensaje', format('Fecha suspendida: vehículos y personal liberados, %s reservas a reubicar.', n)));
END $$;

CREATE OR REPLACE FUNCTION public.publicar_rutas(p_fecha uuid, p_hojas jsonb, p_clave text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE prev jsonb; h jsonb; v record; f record; v_pers int; v_kg numeric; v_ripio boolean; v_res uuid[]; v_paq uuid[];
BEGIN
  IF NOT public.es_coord() THEN RAISE EXCEPTION 'Solo coordinación publica rutas'; END IF;
  prev := public._op_previa(p_clave); IF prev IS NOT NULL THEN RETURN prev; END IF;
  SELECT f.*, s.exige_4x4, s.punto_inicio INTO f FROM public.fechas f JOIN public.salidas s ON s.id = f.salida_id WHERE f.id = p_fecha FOR UPDATE OF f;
  IF NOT FOUND THEN RAISE EXCEPTION 'Fecha inexistente'; END IF;
  IF f.estado IN ('Suspendida','Realizada','En curso') THEN RAISE EXCEPTION 'No se puede publicar una fecha %', f.estado; END IF;
  IF jsonb_array_length(p_hojas) = 0 THEN RAISE EXCEPTION 'No hay hojas de ruta para publicar'; END IF;
  DELETE FROM public.hojas_ruta WHERE fecha_id = p_fecha AND cerrada = false;
  FOR h IN SELECT * FROM jsonb_array_elements(p_hojas) LOOP
    SELECT * INTO v FROM public.vehiculos WHERE id = (h->>'vehiculo_id')::uuid;
    IF NOT FOUND THEN RAISE EXCEPTION 'Vehículo inexistente'; END IF;
    IF v.service_fecha = f.fecha THEN RAISE EXCEPTION '% está en service ese día', v.nombre; END IF;
    IF v.km_ultimo_service >= 10000 THEN RAISE EXCEPTION '% superó 10.000 km sin service', v.nombre; END IF;
    SELECT array_agg(DISTINCT x::uuid) INTO v_res FROM jsonb_array_elements(h->'paradas_ordenadas') p, jsonb_array_elements_text(COALESCE(p->'reserva_ids','[]')) x;
    SELECT array_agg(DISTINCT x::uuid) INTO v_paq FROM jsonb_array_elements(h->'paradas_ordenadas') p, jsonb_array_elements_text(COALESCE(p->'paquete_ids','[]')) x;
    SELECT COALESCE(sum(lugares),0) INTO v_pers FROM public.reservas WHERE id = ANY(COALESCE(v_res,'{}')) AND fecha_id = p_fecha;
    v_pers := v_pers + jsonb_array_length(COALESCE(h->'guia_ids','[]'));
    IF v_pers > v.asientos THEN RAISE EXCEPTION '% excede asientos (% de %)', v.nombre, v_pers, v.asientos; END IF;
    SELECT v_pers * 10 + COALESCE(sum(kg_unitario * cantidad),0) INTO v_kg FROM public.paquetes WHERE id = ANY(COALESCE(v_paq,'{}'));
    IF v_kg > v.carga_max THEN RAISE EXCEPTION '% excede la carga (% de % kg)', v.nombre, v_kg, v.carga_max; END IF;
    SELECT f.exige_4x4 OR EXISTS (SELECT 1 FROM jsonb_array_elements(h->'paradas_ordenadas') p JOIN public.zonas z ON z.nombre = p->>'zona' WHERE z.ripio) INTO v_ripio;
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

CREATE OR REPLACE FUNCTION public.marcar_parada(p_hoja uuid, p_reserva uuid, p_estado text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE h record;
BEGIN
  IF p_estado NOT IN ('Recogida','Ausente') THEN RAISE EXCEPTION 'Estado inválido'; END IF;
  SELECT * INTO h FROM public.hojas_ruta WHERE id = p_hoja;
  IF NOT FOUND THEN RAISE EXCEPTION 'Hoja inexistente'; END IF;
  IF NOT (public.es_coord() OR h.chofer_id = public.mi_personal_id() OR public.mi_personal_id() = ANY(h.guia_ids)) THEN RAISE EXCEPTION 'Esta hoja no es tuya'; END IF;
  IF h.cerrada THEN RAISE EXCEPTION 'La salida ya se cerró'; END IF;
  IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements(h.paradas_ordenadas) p, jsonb_array_elements_text(COALESCE(p->'reserva_ids','[]')) x WHERE x::uuid = p_reserva) THEN
    RAISE EXCEPTION 'La reserva no está en esta hoja'; END IF;
  UPDATE public.reservas SET estado = p_estado WHERE id = p_reserva AND estado IN ('Confirmada','Pendiente','Recogida','Ausente');
  UPDATE public.fechas SET estado = 'En curso' WHERE id = h.fecha_id AND estado = 'Planificada';
  RETURN jsonb_build_object('ok', true, 'estado', p_estado);
END $$;

CREATE OR REPLACE FUNCTION public.registrar_cierre(p_fecha uuid, p_clave text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE prev jsonb; h record; km numeric := 0;
BEGIN
  prev := public._op_previa(p_clave); IF prev IS NOT NULL THEN RETURN prev; END IF;
  IF NOT (public.es_coord() OR EXISTS (SELECT 1 FROM public.hojas_ruta WHERE fecha_id = p_fecha AND public.mi_personal_id() = ANY(guia_ids))) THEN
    RAISE EXCEPTION 'Solo el guía de la salida o coordinación'; END IF;
  PERFORM 1 FROM public.fechas WHERE id = p_fecha FOR UPDATE;
  IF EXISTS (SELECT 1 FROM public.fechas WHERE id = p_fecha AND estado = 'Realizada') THEN RAISE EXCEPTION 'La salida ya estaba cerrada'; END IF;
  FOR h IN SELECT * FROM public.hojas_ruta WHERE fecha_id = p_fecha AND cerrada = false FOR UPDATE LOOP
    UPDATE public.vehiculos SET km_ultimo_service = km_ultimo_service + h.km_total WHERE id = h.vehiculo_id;
    UPDATE public.hojas_ruta SET cerrada = true WHERE id = h.id;
    km := km + h.km_total;
  END LOOP;
  UPDATE public.reservas SET estado = 'Completada' WHERE fecha_id = p_fecha AND estado = 'Recogida';
  UPDATE public.fechas SET estado = 'Realizada' WHERE id = p_fecha;
  RETURN public._op_guardar(p_clave, jsonb_build_object('ok', true, 'mensaje', format('Salida cerrada. Se sumaron %s km a los vehículos.', km)));
END $$;

REVOKE EXECUTE ON FUNCTION public._op_previa(text), public._op_guardar(text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.refrescar_estados() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.crear_reserva(uuid,text,int,text,text,text), public.registrar_sena(uuid,numeric,text), public.cancelar_reserva(uuid,text),
  public.suspender_fecha(uuid,text), public.publicar_rutas(uuid,jsonb,text), public.marcar_parada(uuid,uuid,text), public.registrar_cierre(uuid,text),
  public.has_role(uuid, public.app_role), public.es_coord(), public.es_staff(), public.mi_personal_id(), public.ve_fecha(uuid) TO authenticated;
