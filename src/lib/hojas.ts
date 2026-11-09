import { supabase } from "@/integrations/supabase/client";
import type { Parada } from "./planner";

export async function cargarHojas(filtro: { id?: string; fechaId?: string }) {
  let q = supabase.from("hojas_ruta").select("*, vehiculos(nombre, asientos, carga_max), personal(nombre), fechas(id, fecha, estado, salidas(nombre, hora_inicio, punto_inicio, duracion_horas))");
  if (filtro.id) q = q.eq("id", filtro.id);
  if (filtro.fechaId) q = q.eq("fecha_id", filtro.fechaId);
  const { data, error } = await q.order("hora_salida_base");
  if (error) throw error;
  const hojas = (data ?? []).map((h) => ({ ...h, paradas: h.paradas_ordenadas as unknown as Parada[] }));
  const fechaIds = [...new Set(hojas.map((h) => h.fecha_id))];
  const { data: reservas } = fechaIds.length
    ? await supabase.from("reservas").select("id, nombre_caminante, telefono, lugares, estado, zona_recogida, fecha_id").in("fecha_id", fechaIds)
    : { data: [] };
  const guiaIds = [...new Set(hojas.flatMap((h) => h.guia_ids))];
  const { data: guias } = guiaIds.length ? await supabase.from("personal").select("id, nombre").in("id", guiaIds) : { data: [] };
  return { hojas, reservas: reservas ?? [], guias: guias ?? [] };
}
