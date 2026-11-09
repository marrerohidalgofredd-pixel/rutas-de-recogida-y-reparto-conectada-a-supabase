import { describe, expect, it } from "vitest";
import {
  proponerRutas, recalcularHoja, guiasNecesarios, calcularMargen, vehiculosDisponibles, choferDisponible,
  senaMinima, type Distancia, type Vehiculo, type Salida, type Zona, minutoAbs, ordenarPorCercania,
} from "./planner";

// Tabla de prueba del briefing
const pares: [string, string, number, number][] = [
  ["Villa General Belgrano", "Santa Rosa de Calamuchita", 15, 13],
  ["Villa General Belgrano", "Los Reartes", 12, 10],
  ["Villa General Belgrano", "Villa Berna", 30, 28],
  ["Villa Berna", "La Cumbrecita", 12, 12],
  ["Villa General Belgrano", "Villa Alpina", 65, 50],
  ["Santa Rosa de Calamuchita", "Los Reartes", 25, 23],
];
const dist: Distancia[] = pares.map(([a, b, m, k]) => ({ zona_a: a, zona_b: b, minutos: m, km: k }));
const zonas: Zona[] = [
  { nombre: "Villa General Belgrano", ripio: false }, { nombre: "Santa Rosa de Calamuchita", ripio: false },
  { nombre: "Los Reartes", ripio: false }, { nombre: "Villa Alpina", ripio: true }, { nombre: "Puesto Moisés López", ripio: false },
];
const v = (id: string, nombre: string, asientos: number, carga: number, es4: boolean, costo: number, km = 0, service: string | null = null): Vehiculo =>
  ({ id, nombre, asientos, carga_max: carga, es_4x4: es4, costo_km: costo, km_ultimo_service: km, service_fecha: service });
const combi = v("combi", "Combi", 14, 150, false, 900);
const sierra = v("sierra", "Camioneta 4x4 Sierra", 6, 350, true, 1200);
const cumbre = v("cumbre", "Camioneta 4x4 Cumbre", 4, 500, true, 1400);
const vehiculos = [combi, sierra, cumbre];
const salida: Salida = { hora_inicio: "08:00:00", punto_inicio: "Villa Alpina", exige_4x4: true, nivel: "Medio", duracion_dias: 1, duracion_horas: 7, precio: 72000 };
const R = (id: string, zona: string, lugares: number, estado = "Confirmada") => ({ id, zona_recogida: zona, lugares, nombre_caminante: id, estado });
const reservas = [R("sr", "Santa Rosa de Calamuchita", 2), R("vgb", "Villa General Belgrano", 2), R("lr", "Los Reartes", 3)];
const paquetes = [
  { id: "vianda", tipo: "Vianda", kg_unitario: 1, cantidad: 7, punto_entrega: "Puesto Moisés López", costo: 42000 },
  { id: "agua", tipo: "Agua", kg_unitario: 2, cantidad: 7, punto_entrega: "Puesto Moisés López", costo: 42000 },
];
const personal = [
  { id: "lautaro", nombre: "Lautaro Ferreyra", tipo: "guia" as const, nivel: "Alto" as const, conduce: true },
  { id: "micaela", nombre: "Micaela Oviedo", tipo: "guia" as const, nivel: "Alto" as const, conduce: false },
  { id: "bruno", nombre: "Bruno Heredia", tipo: "guia" as const, nivel: "Medio" as const, conduce: false },
  { id: "ramon", nombre: "Ramón Aguirre", tipo: "chofer" as const, nivel: "Bajo" as const, conduce: true },
  { id: "silvia", nombre: "Silvia Paredes", tipo: "chofer" as const, nivel: "Bajo" as const, conduce: true },
];
const caso = (extra: Partial<Parameters<typeof proponerRutas>[0]> = {}) =>
  proponerRutas({ fecha: "2026-11-15", salida, reservas, vehiculos, paquetes, personal, ocupaciones: [], dist, zonas, ...extra });

describe("ejemplo de cálculo del briefing (Camioneta Sierra)", () => {
  const h = recalcularHoja({
    vehiculo_id: "sierra", chofer_id: null, guia_ids: [], conductor_guia: false,
    paradas: ordenarPorCercania([
      { tipo: "recogida" as const, zona: "Villa General Belgrano", reserva_ids: [], paquete_ids: [], personas: 2, kg: 0, hora: "", etiqueta: "" },
      { tipo: "recogida" as const, zona: "Santa Rosa de Calamuchita", reserva_ids: [], paquete_ids: [], personas: 2, kg: 0, hora: "", etiqueta: "" },
    ], dist, "Villa Alpina"),
  }, { salida, dist, vehiculo: sierra, zonas });
  it("recoge primero en Santa Rosa y después en Villa General Belgrano", () => expect(h.paradas.map((p) => p.zona)).toEqual(["Santa Rosa de Calamuchita", "Villa General Belgrano"]));
  it("primera parada 6:10, salida de la base 5:55, llegada 7:40", () => {
    expect(h.paradas[0].hora).toBe("06:10");
    expect(h.hora_salida_base).toBe("05:55");
    expect(h.hora_llegada).toBe("07:40");
  });
  it("90 minutos justo en el límite: sin aviso", () => expect(h.avisos.filter((a) => a.includes("90"))).toEqual([]));
  it("ida y vuelta a la base: 126 km, $151.200", () => {
    expect(h.km_total).toBe(126);
    expect(h.km_total * sierra.costo_km).toBe(151200);
  });
});

describe("caso del domingo: Puesto Moisés López y Cascada Las Petacas", () => {
  it("rechaza la combi por el ripio y usa las dos camionetas", () => {
    const p = caso();
    expect(p.rechazos.join()).toContain("No entra por el ripio, elegí una 4x4");
    expect(p.hojas.map((h) => h.vehiculo_id).sort()).toEqual(["cumbre", "sierra"]);
    expect(p.sinAsignar).toEqual([]);
  });
  it("cada camioneta tiene un chofer distinto", () => {
    const ids = caso().hojas.map((h) => h.chofer_id);
    expect(new Set(ids).size).toBe(2);
  });
  it("la salida más temprana desde la base es a las 5:55", () => {
    expect(caso().hojas.map((h) => h.hora_salida_base).sort()[0]).toBe("05:55");
  });
  it("solo entran las reservas Confirmadas", () => {
    const p = caso({ reservas: [...reservas, R("pend", "Los Reartes", 4, "Pendiente")] });
    expect(p.hojas.flatMap((h) => h.paradas.flatMap((x) => x.reserva_ids))).not.toContain("pend");
  });
});

describe("reglas", () => {
  it("nueve caminantes requieren 2 guías y ocupan 11 asientos", () => {
    expect(guiasNecesarios(9)).toBe(2);
    expect(9 + guiasNecesarios(9)).toBe(11);
  });
  it("con 9 caminantes las dos camionetas (10 asientos) no alcanzan", () => {
    const p = caso({ reservas: [R("a", "Los Reartes", 3), R("b", "Santa Rosa de Calamuchita", 3), R("c", "Villa General Belgrano", 3)], paquetes: [] });
    const asignados = p.hojas.reduce((s, h) => s + h.personas, 0);
    expect(asignados).toBeLessThan(11);
    expect(p.sinAsignar.length + p.avisos.filter((a) => a.includes("guía")).length).toBeGreaterThan(0);
  });
  it("vehículo con service en la fecha no aparece; aviso a 9.000 km y bloqueo a 10.000", () => {
    const r = vehiculosDisponibles([{ ...sierra, service_fecha: "2026-11-15" }, { ...cumbre, km_ultimo_service: 9000 }, { ...combi, km_ultimo_service: 10000 }], "2026-11-15");
    expect(r.disponibles.map((x) => x.id)).toEqual(["cumbre"]);
    expect(r.avisos.some((a) => a.includes("Cumbre"))).toBe(true);
    expect(r.avisos.some((a) => a.includes("Combi") && a.includes("bloqueado"))).toBe(true);
  });
  it("chofer: máximo 8 h de volante por día y 10 h de descanso", () => {
    const inicio = minutoAbs("2026-11-15", "06:00");
    expect(choferDisponible("ramon", "2026-11-15", inicio, 200, [{ personal_id: "ramon", fecha: "2026-11-15", minutos_volante: 300, inicio: 0, fin: 0 }])).toBe(false);
    expect(choferDisponible("ramon", "2026-11-15", inicio, 200, [{ personal_id: "ramon", fecha: "2026-11-14", minutos_volante: 300, inicio: inicio - 900, fin: inicio - 300 }])).toBe(false);
    expect(choferDisponible("ramon", "2026-11-15", inicio, 200, [{ personal_id: "ramon", fecha: "2026-11-14", minutos_volante: 300, inicio: inicio - 1300, fin: inicio - 700 }])).toBe(true);
  });
  it("nivel Alto exige guía con habilitación Alto", () => {
    const p = caso({ salida: { ...salida, nivel: "Alto" }, personal: personal.map((x) => x.tipo === "guia" ? { ...x, nivel: "Medio" as const } : x) });
    expect(p.avisos.join()).toContain("Faltan guías");
  });
  it("salida de 2 días bloquea al guía también el segundo día", () => {
    const soloLautaro = personal.filter((x) => x.id !== "micaela" && x.id !== "bruno");
    const p = caso({ salida: { ...salida, duracion_dias: 2 }, personal: soloLautaro, ocupaciones: [{ personal_id: "lautaro", fecha: "2026-11-16", minutos_volante: 0, inicio: 0, fin: 0 }] });
    expect(p.avisos.join()).toContain("Faltan guías");
  });
  it("seña del 30%", () => expect(senaMinima(2, 72000)).toBe(43200));
  it("margen = ingresos − km×costo − $40.000 por guía/día − paquetes − 12%", () => {
    const m = calcularMargen({ ingresos: 504000, hojas: [{ km_total: 126, costo_km: 1200 }], guias: 1, dias: 1, costoPaquetes: 84000 });
    expect(m.margen).toBe(504000 - 151200 - 40000 - 84000 - 60480);
  });
});

describe("criterios de aceptación adicionales", () => {
  const base = (veh: Vehiculo, paradas: { zona: string; personas: number; kg: number; tipo?: "recogida" | "entrega" }[], guias: string[] = []) =>
    recalcularHoja({ vehiculo_id: veh.id, chofer_id: null, guia_ids: guias, conductor_guia: false,
      paradas: paradas.map((p) => ({ tipo: p.tipo ?? "recogida", zona: p.zona, reserva_ids: [], paquete_ids: [], personas: p.personas, kg: p.kg, hora: "", etiqueta: "" })) },
      { salida, dist, vehiculo: veh, zonas });
  it("una ruta a Villa Alpina con vehículo no 4x4 se rechaza explicando el ripio", () => {
    expect(base(combi, [{ zona: "Los Reartes", personas: 2, kg: 0 }]).avisos).toContain("No entra por el ripio, elegí una 4x4.");
  });
  it("caminantes + guías por encima de los asientos da aviso", () => {
    expect(base(cumbre, [{ zona: "Los Reartes", personas: 4, kg: 0 }], ["g1"]).avisos).toContain("Excede asientos: 5 de 4.");
  });
  it("mochilas (10 kg por persona) + paquetes por encima de la carga da aviso", () => {
    expect(base(combi, [{ zona: "Los Reartes", personas: 10, kg: 60 }]).avisos).toContain("Excede la carga: 160 de 150 kg.");
  });
  it("cambiar el orden de las paradas recalcula horarios y km", () => {
    const a = base(sierra, [{ zona: "Los Reartes", personas: 2, kg: 0 }, { zona: "Santa Rosa de Calamuchita", personas: 2, kg: 0 }]);
    const b = base(sierra, [{ zona: "Santa Rosa de Calamuchita", personas: 2, kg: 0 }, { zona: "Los Reartes", personas: 2, kg: 0 }]);
    expect(a.paradas.map((x) => x.hora)).toEqual(["05:43", "06:11"]);
    expect(b.paradas.map((x) => x.hora)).toEqual(["05:46", "06:14"]);
    const sinParada = base(sierra, [{ zona: "Los Reartes", personas: 2, kg: 0 }]);
    expect(sinParada.km_total).not.toBe(a.km_total);
  });
  it("llega al punto de inicio 20 min antes (8:00 → 7:40)", () => {
    expect(base(sierra, [{ zona: "Los Reartes", personas: 2, kg: 0 }]).hora_llegada).toBe("07:40");
  });
  it("más de 90 min desde la primera recogida da aviso", () => {
    const h = base(sierra, [{ zona: "Santa Rosa de Calamuchita", personas: 1, kg: 0 }, { zona: "Los Reartes", personas: 1, kg: 0 }, { zona: "Villa General Belgrano", personas: 1, kg: 0 }]);
    expect(h.avisos.some((x) => x.includes("máximo 90"))).toBe(true);
  });
  it("un guía cada 8 caminantes redondeando hacia arriba", () => {
    expect([guiasNecesarios(8), guiasNecesarios(9), guiasNecesarios(17)]).toEqual([1, 2, 3]);
  });
  it("el guía maneja solo con grupo ≤ 6 y si tiene la habilitación", () => {
    const soloGuias = personal.filter((p) => p.tipo === "guia");
    const chico = caso({ personal: soloGuias, reservas: [R("a", "Los Reartes", 3)] });
    expect(chico.hojas[0].conductor_guia).toBe(true);
    expect(chico.hojas[0].guia_ids).toContain("lautaro");
    const sinHabilitacion = caso({ personal: soloGuias.map((p) => ({ ...p, conduce: false })), reservas: [R("a", "Los Reartes", 3)] });
    expect(sinHabilitacion.hojas[0]?.conductor_guia ?? false).toBe(false);
  });
});
