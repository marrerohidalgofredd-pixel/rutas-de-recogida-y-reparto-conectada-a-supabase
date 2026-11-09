// Lógica pura del planificador de rutas (sin dependencias de UI ni de base de datos).
export const BASE = "Villa General Belgrano";
export const KG_MOCHILA = 10;
export const MIN_PARADA = 5;
export const MIN_ENTREGA = 10;
export const MIN_ANTES_INICIO = 20;
export const MAX_RECOGIDA = 90;
export const CAMINANTES_POR_GUIA = 8;
export const MAX_VOLANTE = 8 * 60;
export const MIN_DESCANSO = 10 * 60;
export const KM_AVISO = 9000;
export const KM_BLOQUEO = 10000;
export const VIATICO_GUIA_DIA = 40000;
export const HONORARIO = 0.12;
export const SENA_MINIMA = 0.3;

export type Zona = { nombre: string; ripio: boolean };
export type Distancia = { zona_a: string; zona_b: string; minutos: number; km: number };
export type Reserva = { id: string; zona_recogida: string; lugares: number; nombre_caminante: string; estado: string };
export type Vehiculo = {
  id: string; nombre: string; asientos: number; carga_max: number; es_4x4: boolean;
  costo_km: number; km_ultimo_service: number; service_fecha: string | null;
};
export type Paquete = { id: string; tipo: string; kg_unitario: number; cantidad: number; punto_entrega: string; costo: number };
export type Persona = { id: string; nombre: string; tipo: "guia" | "chofer"; nivel: "Bajo" | "Medio" | "Alto"; conduce: boolean };
export type Salida = {
  hora_inicio: string; punto_inicio: string; exige_4x4: boolean; nivel: "Bajo" | "Medio" | "Alto";
  duracion_dias: number; duracion_horas: number; precio: number;
};
/** Ocupación ya publicada de una persona en otro día/salida (minutos absolutos desde epoch/60000). */
export type Ocupacion = { personal_id: string; fecha: string; minutos_volante: number; inicio: number; fin: number };

export type Parada = {
  tipo: "recogida" | "entrega"; zona: string; reserva_ids: string[]; paquete_ids: string[];
  personas: number; kg: number; hora: string; etiqueta: string;
};
export type Hoja = {
  vehiculo_id: string; chofer_id: string | null; guia_ids: string[]; conductor_guia: boolean;
  paradas: Parada[]; hora_salida_base: string; hora_llegada: string; km_total: number; minutos_volante: number;
  personas: number; kg: number; avisos: string[];
};

// ---------- utilidades ----------
export const aMin = (h: string) => { const [a, b] = h.split(":").map(Number); return a * 60 + b; };
export const aHora = (m: number) => {
  const x = ((Math.round(m) % 1440) + 1440) % 1440;
  return `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`;
};
export const sumarDias = (fecha: string, n: number) => {
  const d = new Date(fecha + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10);
};
export const minutoAbs = (fecha: string, hora: string) => Math.round(Date.parse(fecha + "T00:00:00Z") / 60000) + aMin(hora);

/** Tramo según la tabla. Los pares que no figuran se calculan pasando por la base. Sin datos: 0 min y faltante=true. */
export function tramo(dist: Distancia[], a: string, b: string): { minutos: number; km: number; faltante?: boolean; viaBase?: boolean } {
  if (a === b) return { minutos: 0, km: 0 };
  const d = dist.find((x) => x.zona_a === a && x.zona_b === b) ?? dist.find((x) => x.zona_a === b && x.zona_b === a);
  if (d) return { minutos: d.minutos, km: Number(d.km) };
  if (a !== BASE && b !== BASE) {
    const x = tramo(dist, a, BASE), y = tramo(dist, BASE, b);
    return { minutos: x.minutos + y.minutos, km: x.km + y.km, faltante: !!(x.faltante || y.faltante), viaBase: true };
  }
  return { minutos: 0, km: 0, faltante: true };
}

export const guiasNecesarios = (caminantes: number) => Math.ceil(caminantes / CAMINANTES_POR_GUIA);
export const senaMinima = (lugares: number, precio: number) => Math.round(lugares * precio * SENA_MINIMA);
export const pesoHoja = (personas: number, kgPaquetes: number) => personas * KG_MOCHILA + kgPaquetes;

export function estadoKm(v: Pick<Vehiculo, "km_ultimo_service">): "ok" | "aviso" | "bloqueado" {
  if (v.km_ultimo_service >= KM_BLOQUEO) return "bloqueado";
  if (v.km_ultimo_service >= KM_AVISO) return "aviso";
  return "ok";
}

export function vehiculosDisponibles(vs: Vehiculo[], fecha: string) {
  const avisos: string[] = [];
  const disponibles = vs.filter((v) => {
    if (v.service_fecha === fecha) return false; // en service: no aparece
    const e = estadoKm(v);
    if (e === "bloqueado") { avisos.push(`${v.nombre}: bloqueado, superó ${KM_BLOQUEO.toLocaleString("es-AR")} km sin service.`); return false; }
    if (e === "aviso") avisos.push(`${v.nombre}: lleva ${Math.round(v.km_ultimo_service).toLocaleString("es-AR")} km, programá el service.`);
    return true;
  });
  return { disponibles, avisos };
}

export const MSG_RIPIO = "No entra por el ripio, elegí una 4x4";

export function rutaExige4x4(salida: Pick<Salida, "exige_4x4" | "punto_inicio">, zonas: Zona[], paradas: { zona: string }[]) {
  const ripio = new Set(zonas.filter((z) => z.ripio).map((z) => z.nombre));
  return salida.exige_4x4 || ripio.has(salida.punto_inicio) || paradas.some((p) => ripio.has(p.zona));
}

/** Recalcula horarios, km y avisos de una hoja respetando el orden actual de paradas. */
export function recalcularHoja(hoja: Omit<Hoja, "hora_salida_base" | "hora_llegada" | "km_total" | "minutos_volante" | "avisos" | "personas" | "kg">, ctx: {
  salida: Salida; dist: Distancia[]; vehiculo: Vehiculo; zonas: Zona[];
}): Hoja {
  const { salida, dist, vehiculo } = ctx;
  const llegada = aMin(salida.hora_inicio) - MIN_ANTES_INICIO;
  let pos = BASE; let t = 0; let km = 0; let viaje = 0;
  const marcas: number[] = [];
  const faltan = new Set<string>();
  const leg = (a: string, b: string) => { const l = tramo(dist, a, b); if (l.faltante) faltan.add(`${a} – ${b}`); return l; };
  for (const p of hoja.paradas) {
    const l = leg(pos, p.zona); t += l.minutos; km += l.km; viaje += l.minutos;
    marcas.push(t); t += p.tipo === "recogida" ? MIN_PARADA : MIN_ENTREGA; pos = p.zona;
  }
  const fin = leg(pos, salida.punto_inicio); t += fin.minutos; km += fin.km; viaje += fin.minutos;
  const regreso = leg(salida.punto_inicio, BASE);
  const salidaBase = llegada - t;
  const paradas = hoja.paradas.map((p, i) => ({ ...p, hora: aHora(salidaBase + marcas[i]) }));
  const personas = paradas.reduce((s, p) => s + p.personas, 0) + hoja.guia_ids.length;
  const kgPaq = paradas.reduce((s, p) => s + p.kg, 0);
  const kg = pesoHoja(personas, kgPaq);
  const avisos: string[] = [];
  const recog = paradas.map((p, i) => ({ p, i })).filter((x) => x.p.tipo === "recogida");
  if (recog.length) {
    // Desde la primera recogida hasta llegar al punto de inicio.
    const ventana = t - marcas[recog[0].i];
    if (ventana > MAX_RECOGIDA) avisos.push(`Desde la primera recogida hasta el inicio pasan ${ventana} min (máximo ${MAX_RECOGIDA}): hace falta otro vehículo.`);
  }
  if (personas > vehiculo.asientos) avisos.push(`Excede asientos: ${personas} de ${vehiculo.asientos}.`);
  if (kg > vehiculo.carga_max) avisos.push(`Excede la carga: ${kg} de ${vehiculo.carga_max} kg.`);
  if (!vehiculo.es_4x4 && rutaExige4x4(salida, ctx.zonas, paradas)) avisos.push(MSG_RIPIO + ".");
  for (const f of faltan) avisos.push(`Falta en la tabla el tramo ${f}: se tomó como 0 min.`);
  const kmTotal = Math.round((km + regreso.km) * 10) / 10; // ida + vuelta a la base
  const volante = viaje + regreso.minutos;
  return { ...hoja, paradas, hora_salida_base: aHora(salidaBase), hora_llegada: aHora(llegada), km_total: kmTotal, minutos_volante: volante, personas, kg, avisos };
}

/**
 * Orden: desde la base, siempre a la zona pendiente más cercana según la tabla.
 * La recogida en la propia base se hace al pasar por ella (cuando el tramo siguiente se calcula vía base);
 * las entregas sin distancia en la tabla van al final, antes del punto de inicio.
 */
export function ordenarPorCercania<T extends { zona: string }>(paradas: T[], dist: Distancia[], destino?: string): T[] {
  const enBase = paradas.filter((p) => p.zona === BASE);
  const sinDatos = paradas.filter((p) => p.zona !== BASE && tramo(dist, BASE, p.zona).faltante);
  const rest = paradas.filter((p) => !enBase.includes(p) && !sinDatos.includes(p));
  const out: T[] = []; let pos = BASE;
  while (rest.length) {
    let best = 0;
    for (let i = 1; i < rest.length; i++) if (tramo(dist, pos, rest[i].zona).minutos < tramo(dist, pos, rest[best].zona).minutos) best = i;
    const [p] = rest.splice(best, 1); out.push(p); pos = p.zona;
  }
  if (enBase.length) {
    const sig = [...out.map((p) => p.zona), destino ?? BASE];
    let idx = 0;
    for (let i = 0; i < out.length; i++) if (tramo(dist, out[i].zona, sig[i + 1]).viaBase) { idx = i + 1; break; }
    out.splice(idx, 0, ...enBase);
  }
  return [...out, ...sinDatos];
}

export function choferDisponible(id: string, fecha: string, inicio: number, volante: number, ocup: Ocupacion[]) {
  const mias = ocup.filter((o) => o.personal_id === id);
  const mismoDia = mias.filter((o) => o.fecha === fecha).reduce((s, o) => s + o.minutos_volante, 0);
  if (mismoDia + volante > MAX_VOLANTE) return false;
  return mias.every((o) => o.fecha === fecha || o.fin + MIN_DESCANSO <= inicio || o.inicio >= inicio + 24 * 60);
}

export type Propuesta = { hojas: Hoja[]; rechazos: string[]; avisos: string[]; sinAsignar: { reserva: Reserva; motivo: string }[]; guias_necesarios: number };

export function proponerRutas(input: {
  fecha: string; salida: Salida; reservas: Reserva[]; vehiculos: Vehiculo[]; paquetes: Paquete[];
  personal: Persona[]; ocupaciones: Ocupacion[]; dist: Distancia[]; zonas: Zona[];
}): Propuesta {
  const { fecha, salida, dist, zonas } = input;
  const ripio = new Set(zonas.filter((z) => z.ripio).map((z) => z.nombre));
  const activas = input.reservas.filter((r) => r.estado === "Confirmada"); // solo Confirmadas entran al planificador
  const total = activas.reduce((s, r) => s + r.lugares, 0);
  const rechazos: string[] = []; const avisos: string[] = [];
  const { disponibles, avisos: avKm } = vehiculosDisponibles(input.vehiculos, fecha); avisos.push(...avKm);
  const todo4x4 = salida.exige_4x4 || ripio.has(salida.punto_inicio);
  let flota = disponibles;
  if (todo4x4) {
    flota = disponibles.filter((v) => { if (!v.es_4x4) rechazos.push(`${v.nombre}: ${MSG_RIPIO}.`); return v.es_4x4; });
  }
  flota = [...flota].sort((a, b) => Number(b.es_4x4) - Number(a.es_4x4) || a.asientos - b.asientos);

  // Guías: 1 cada 8, nivel Alto exige habilitación Alto, bloqueados todos los días de la salida.
  const dias = Array.from({ length: Math.max(1, salida.duracion_dias) }, (_, i) => sumarDias(fecha, i));
  const nGuias = total > 0 ? guiasNecesarios(total) : 0;
  const guiasLibres = input.personal.filter((p) => p.tipo === "guia" && (salida.nivel !== "Alto" || p.nivel === "Alto")
    && !input.ocupaciones.some((o) => o.personal_id === p.id && dias.includes(o.fecha)));
  if (guiasLibres.length < nGuias) avisos.push(`Faltan guías habilitados: se necesitan ${nGuias}, hay ${guiasLibres.length}.`);

  type Carga = { v: Vehiculo; guias: string[]; reservas: Reserva[]; paquetes: Paquete[] };
  const cargas: Carga[] = flota.map((v) => ({ v, guias: [], reservas: [], paquetes: [] }));
  const pers = (c: Carga) => c.guias.length + c.reservas.reduce((s, r) => s + r.lugares, 0);
  const kgOf = (c: Carga) => pesoHoja(pers(c), c.paquetes.reduce((s, p) => s + p.kg_unitario * p.cantidad, 0));
  const admiteZona = (c: Carga, zona: string) => c.v.es_4x4 || !ripio.has(zona);
  const guiasAsignar = guiasLibres.slice(0, nGuias).map((g) => g.id);
  const libresTotal = () => cargas.reduce((s, c) => s + c.v.asientos - pers(c), 0);

  const sinAsignar: Propuesta["sinAsignar"] = [];
  const porZona = new Map<string, Reserva[]>();
  for (const r of activas) porZona.set(r.zona_recogida, [...(porZona.get(r.zona_recogida) ?? []), r]);
  const tam = (rs: Reserva[]) => rs.reduce((s, r) => s + r.lugares, 0);
  // primero las zonas que exigen 4x4, después las más grandes
  const grupos = [...porZona.entries()].sort((a, b) => Number(ripio.has(b[0])) - Number(ripio.has(a[0])) || tam(b[1]) - tam(a[1]));
  const cabe = (c: Carga, n: number) => pers(c) + n <= c.v.asientos && kgOf(c) + n * KG_MOCHILA <= c.v.carga_max
    && libresTotal() - n >= guiasAsignar.length;
  for (const [zona, rs] of grupos) {
    const n = rs.reduce((s, r) => s + r.lugares, 0);
    const c = cargas.find((c) => admiteZona(c, zona) && cabe(c, n));
    if (c) { c.reservas.push(...rs); continue; }
    for (const r of [...rs].sort((a, b) => b.lugares - a.lugares)) {
      const c2 = cargas.find((c) => admiteZona(c, zona) && cabe(c, r.lugares));
      if (c2) c2.reservas.push(r);
      else sinAsignar.push({ reserva: r, motivo: ripio.has(zona) && !cargas.some((c) => c.v.es_4x4) ? MSG_RIPIO : "No hay asientos o carga suficientes sin partir la reserva" });
    }
  }
  // Paquetes agrupados por punto de entrega: al vehículo en uso con más carga libre.
  const porPunto = new Map<string, Paquete[]>();
  for (const p of input.paquetes) porPunto.set(p.punto_entrega, [...(porPunto.get(p.punto_entrega) ?? []), p]);
  for (const [punto, ps] of porPunto) {
    const kg = ps.reduce((s, p) => s + p.kg_unitario * p.cantidad, 0);
    const candidatas = cargas.filter((c) => admiteZona(c, punto) && kgOf(c) + kg <= c.v.carga_max);
    const enUso = candidatas.filter((c) => pers(c) > 0);
    const pool = enUso.length ? enUso : candidatas;
    let best: Carga | undefined;
    for (const c of pool) if (!best || c.v.carga_max - kgOf(c) >= best.v.carga_max - kgOf(best)) best = c;
    if (best) best.paquetes.push(...ps); else avisos.push(`Los paquetes para ${punto} (${kg} kg) no entran en ningún vehículo.`);
  }

  // Guías: al vehículo con pasajeros que tenga asiento libre (en orden).
  for (const g of guiasAsignar) {
    const d = cargas.find((c) => c.reservas.length && pers(c) < c.v.asientos && kgOf(c) + KG_MOCHILA <= c.v.carga_max);
    if (d) d.guias.push(g); else avisos.push("No queda asiento para un guía: hace falta otro vehículo.");
  }
  const usados = cargas.filter((c) => c.reservas.length || c.paquetes.length);
  const ocup = [...input.ocupaciones];
  const choferes = input.personal.filter((p) => p.tipo === "chofer");
  const enEsta = new Set<string>(); // un chofer maneja un solo vehículo por salida
  const hojas = usados.map((c) => {
    const paradas: Parada[] = [];
    const zonasR = new Map<string, Reserva[]>();
    for (const r of c.reservas) zonasR.set(r.zona_recogida, [...(zonasR.get(r.zona_recogida) ?? []), r]);
    for (const [zona, rs] of zonasR) paradas.push({ tipo: "recogida", zona, reserva_ids: rs.map((r) => r.id), paquete_ids: [], personas: rs.reduce((s, r) => s + r.lugares, 0), kg: 0, hora: "", etiqueta: rs.map((r) => `${r.nombre_caminante} (${r.lugares})`).join(", ") });
    const puntos = new Map<string, Paquete[]>();
    for (const p of c.paquetes) puntos.set(p.punto_entrega, [...(puntos.get(p.punto_entrega) ?? []), p]);
    for (const [zona, ps] of puntos) paradas.push({ tipo: "entrega", zona, reserva_ids: [], paquete_ids: ps.map((p) => p.id), personas: 0, kg: ps.reduce((s, p) => s + p.kg_unitario * p.cantidad, 0), hora: "", etiqueta: ps.map((p) => `${p.cantidad} × ${p.tipo}`).join(", ") });
    let h = recalcularHoja({ vehiculo_id: c.v.id, chofer_id: null, guia_ids: c.guias, conductor_guia: false, paradas: ordenarPorCercania(paradas, dist, salida.punto_inicio) }, { salida, dist, vehiculo: c.v, zonas });
    const inicio = minutoAbs(fecha, h.hora_salida_base);
    const fin = inicio + h.minutos_volante + salida.duracion_horas * 60;
    const ch = choferes.find((p) => p.conduce && !enEsta.has(p.id) && choferDisponible(p.id, fecha, inicio, h.minutos_volante, ocup));
    if (ch) { enEsta.add(ch.id); h = { ...h, chofer_id: ch.id }; ocup.push({ personal_id: ch.id, fecha, minutos_volante: h.minutos_volante, inicio, fin }); }
    else {
      const g = input.personal.find((p) => c.guias.includes(p.id) && p.conduce);
      if (g && h.personas <= 6 && choferDisponible(g.id, fecha, inicio, h.minutos_volante, ocup)) {
        h = { ...h, conductor_guia: true }; ocup.push({ personal_id: g.id, fecha, minutos_volante: h.minutos_volante, inicio, fin });
      } else h = { ...h, avisos: [...h.avisos, "Sin chofer disponible (8 h de volante / 10 h de descanso)."] };
    }
    return h;
  });
  return { hojas, rechazos, avisos, sinAsignar, guias_necesarios: nGuias };
}

export function calcularMargen(i: { ingresos: number; hojas: { km_total: number; costo_km: number }[]; guias: number; dias: number; costoPaquetes: number }) {
  const km = i.hojas.reduce((s, h) => s + h.km_total * h.costo_km, 0);
  const viatico = i.guias * i.dias * VIATICO_GUIA_DIA;
  const honorario = i.ingresos * HONORARIO;
  return { ingresos: i.ingresos, km, viatico, paquetes: i.costoPaquetes, honorario, margen: i.ingresos - km - viatico - i.costoPaquetes - honorario };
}

export const ars = (n: number) => "$" + Math.round(n).toLocaleString("es-AR");
