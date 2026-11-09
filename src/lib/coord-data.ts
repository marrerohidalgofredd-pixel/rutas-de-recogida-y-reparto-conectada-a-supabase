import { supabase } from "@/integrations/supabase/client";
import { minutoAbs, sumarDias, type Distancia, type Ocupacion, type Paquete, type Persona, type Reserva, type Salida, type Vehiculo, type Zona } from "./planner";

export async function cargarPlanificador(fechaId: string) {
  await supabase.rpc("refrescar_estados");
  const [f, res, veh, paq, per, dist, zon, hojas, todas] = await Promise.all([
    supabase.from("fechas").select("*, salidas(*)").eq("id", fechaId).single(),
    supabase.from("reservas").select("*").eq("fecha_id", fechaId).order("zona_recogida"),
    supabase.from("vehiculos").select("*").order("nombre"),
    supabase.from("paquetes").select("*").eq("fecha_id", fechaId),
    supabase.from("personal").select("*").order("nombre"),
    supabase.from("distancias").select("*"),
    supabase.from("zonas").select("*"),
    supabase.from("hojas_ruta").select("*").eq("fecha_id", fechaId),
    supabase.from("hojas_ruta").select("chofer_id, guia_ids, conductor_guia, hora_salida_base, minutos_volante, fecha_id, fechas(fecha, salidas(duracion_dias, duracion_horas))").neq("fecha_id", fechaId),
  ]);
  if (f.error) throw f.error;
  const ocupaciones: Ocupacion[] = [];
  for (const h of todas.data ?? []) {
    const fe = h.fechas!; const s = fe.salidas!;
    const inicio = minutoAbs(fe.fecha, h.hora_salida_base);
    const fin = inicio + h.minutos_volante + Number(s.duracion_horas) * 60;
    const dias = Array.from({ length: Math.max(1, s.duracion_dias) }, (_, i) => sumarDias(fe.fecha, i));
    if (h.chofer_id) ocupaciones.push({ personal_id: h.chofer_id, fecha: fe.fecha, minutos_volante: h.minutos_volante, inicio, fin });
    for (const g of h.guia_ids) for (const d of dias) ocupaciones.push({ personal_id: g, fecha: d, minutos_volante: h.conductor_guia ? h.minutos_volante : 0, inicio, fin });
  }
  return {
    fecha: f.data,
    salida: f.data.salidas as unknown as Salida & { id: string; nombre: string; minimo: number; cupo: number },
    reservas: (res.data ?? []) as Reserva[] & { sena: number }[],
    vehiculos: (veh.data ?? []).map((v) => ({ ...v, carga_max: Number(v.carga_max), costo_km: Number(v.costo_km), km_ultimo_service: Number(v.km_ultimo_service) })) as Vehiculo[],
    paquetes: (paq.data ?? []).map((p) => ({ ...p, kg_unitario: Number(p.kg_unitario), costo: Number(p.costo) })) as Paquete[],
    personal: (per.data ?? []) as Persona[],
    dist: (dist.data ?? []).map((d) => ({ ...d, km: Number(d.km) })) as Distancia[],
    zonas: (zon.data ?? []) as Zona[],
    publicadas: hojas.data ?? [],
    ocupaciones,
  };
}
