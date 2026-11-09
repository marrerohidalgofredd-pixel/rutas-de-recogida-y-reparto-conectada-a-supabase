import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { DndContext, closestCenter, PointerSensor, KeyboardSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { SoloRol } from "@/components/solo-rol";
import { EstadoBadge, Vacio } from "@/components/estado-badge";
import { Button } from "@/components/ui/button";
import { cargarPlanificador } from "@/lib/coord-data";
import { BASE, MSG_RIPIO, ars, calcularMargen, proponerRutas, recalcularHoja, rutaExige4x4, vehiculosDisponibles, type Hoja, type Propuesta } from "@/lib/planner";
import { fechaLarga, operar, whatsappUrl } from "@/lib/acciones";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/coord/fecha/$id")({
  head: () => ({ meta: [{ title: "Planificador de rutas — Champaquí Adventure" }, { name: "description", content: "Proponer, ajustar y publicar rutas de recogida y reparto." }, { property: "og:title", content: "Planificador de rutas" }, { property: "og:description", content: "Rutas de recogida y reparto." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => <SoloRol roles={["coordinacion"]}><Planificador /></SoloRol>,
});

function Barra({ valor, max, etiqueta, unidad }: { valor: number; max: number; etiqueta: string; unidad: string }) {
  const pct = Math.min(100, (valor / max) * 100);
  const tono = valor > max ? "bg-destructive" : pct >= 85 ? "bg-secondary" : "bg-primary";
  return (
    <div>
      <div className="flex justify-between text-sm"><span className="font-semibold">{etiqueta}</span><span className={cn(valor > max && "font-bold text-destructive")}>{valor} / {max} {unidad}</span></div>
      <div className="mt-1 h-3 overflow-hidden rounded-sm bg-muted"><div className={cn("h-full transition-all", tono)} style={{ width: `${pct}%` }} /></div>
      {pct >= 85 && valor <= max && <p className="mt-0.5 text-xs text-secondary-foreground/80">Llega justo</p>}
    </div>
  );
}

function ParadaItem({ id, p }: { id: string; p: Hoja["paradas"][number] }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("flex items-center gap-3 rounded-sm border border-border bg-card px-3 py-2", isDragging && "shadow-lg ring-2 ring-secondary")}>
      <button {...attributes} {...listeners} aria-label="Mover parada" className="cursor-grab text-muted-foreground"><GripVertical /></button>
      <span className="font-display w-14 text-lg">{p.hora}</span>
      <span className="flex-1">
        <b>{p.tipo === "entrega" ? "Entrega · " : ""}{p.zona}</b>
        <span className="block text-sm text-muted-foreground">{p.etiqueta}{p.tipo === "entrega" ? ` · ${p.kg} kg` : ""}</span>
      </span>
    </li>
  );
}

function Planificador() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery({ queryKey: ["planificador", id], queryFn: () => cargarPlanificador(id) });
  const [prop, setProp] = useState<Propuesta | null>(null);
  const [publicando, setPublicando] = useState(false);
  const [distConfirmada, setDistConfirmada] = useState(false);
  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  const ctx = useMemo(() => data && { salida: data.salida, dist: data.dist, zonas: data.zonas }, [data]);
  if (isLoading) return <p className="p-8">Cargando…</p>;
  if (error || !data || !ctx) return <p className="p-8">No se pudo cargar la fecha.</p>;
  const { fecha, salida } = data;
  const veh = (vid: string) => data.vehiculos.find((v) => v.id === vid)!;
  const nombre = (pid: string | null) => data.personal.find((p) => p.id === pid)?.nombre ?? "—";
  const activas = data.reservas.filter((r) => r.estado === "Confirmada" || r.estado === "Pendiente");
  const caminantes = activas.reduce((s, r) => s + r.lugares, 0);

  const proponer = () => { setDistConfirmada(false); setProp(proponerRutas({ fecha: fecha.fecha, salida, reservas: data.reservas, vehiculos: data.vehiculos, paquetes: data.paquetes, personal: data.personal, ocupaciones: data.ocupaciones, dist: data.dist, zonas: data.zonas })); };

  const actualizarHoja = (i: number, cambio: (h: Hoja) => Hoja) => {
    if (!prop) return;
    const hojas = prop.hojas.map((h, j) => {
      if (j !== i) return h;
      const n = cambio(h);
      return recalcularHoja(n, { ...ctx, vehiculo: veh(n.vehiculo_id) });
    });
    setProp({ ...prop, hojas });
  };
  const onDragEnd = (i: number) => (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    actualizarHoja(i, (h) => {
      const ids = h.paradas.map((_, k) => `p${i}-${k}`);
      return { ...h, paradas: arrayMove(h.paradas, ids.indexOf(String(e.active.id)), ids.indexOf(String(e.over!.id))) };
    });
  };
  const disponibles = vehiculosDisponibles(data.vehiculos, fecha.fecha).disponibles;

  const publicar = async () => {
    if (!prop) return;
    setPublicando(true);
    try {
      await operar("publicar_rutas", { p_fecha: fecha.id, p_hojas: prop.hojas.map((h) => ({ vehiculo_id: h.vehiculo_id, chofer_id: h.chofer_id ?? "", guia_ids: h.guia_ids, conductor_guia: h.conductor_guia, paradas_ordenadas: h.paradas, hora_salida_base: h.hora_salida_base, km_total: h.km_total, minutos_volante: h.minutos_volante })) });
      setProp(null);
      qc.invalidateQueries({ queryKey: ["planificador", id] });
    } catch { /* toast muestra el conflicto */ } finally { setPublicando(false); }
  };

  const hojasMostradas = prop?.hojas ?? null;
  const faltantes = [...new Set((prop?.hojas ?? []).flatMap((h) => h.avisos.filter((a) => a.startsWith("Falta en la tabla el tramo")).map((a) => a.replace("Falta en la tabla el tramo ", "").replace(": se tomó como 0 min.", ""))))];
  const margen = hojasMostradas && calcularMargen({
    ingresos: data.reservas.filter((r) => r.estado === "Confirmada").reduce((s, r) => s + r.lugares * Number(salida.precio), 0),
    hojas: hojasMostradas.map((h) => ({ km_total: h.km_total, costo_km: veh(h.vehiculo_id).costo_km })),
    guias: new Set(hojasMostradas.flatMap((h) => h.guia_ids)).size, dias: salida.duracion_dias,
    costoPaquetes: data.paquetes.reduce((s, p) => s + p.costo, 0),
  });
  const temprano = hojasMostradas?.map((h) => h.hora_salida_base).sort()[0];

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <Link to="/coord" className="text-sm font-semibold text-primary">← Calendario</Link>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="capitalize text-muted-foreground">{fechaLarga(fecha.fecha)}</p>
          <h1 className="text-3xl">{salida.nombre}</h1>
          <p className="mt-1 text-sm">Inicio {salida.hora_inicio.slice(0, 5)} en {salida.punto_inicio} · {caminantes} caminantes · nivel {salida.nivel} {salida.exige_4x4 && "· ripio (solo 4x4)"}</p>
        </div>
        <div className="flex items-center gap-2"><EstadoBadge estado={fecha.estado} />
          <Button onClick={proponer} disabled={!activas.length || ["Suspendida", "Realizada"].includes(fecha.estado)} className="bg-secondary text-secondary-foreground hover:bg-secondary/90">Proponer rutas</Button>
        </div>
      </div>

      <section className="mt-6 grid gap-3 md:grid-cols-3">
        {[...new Set(activas.map((r) => r.zona_recogida))].map((z) => (
          <div key={z} className="rounded-md bg-primary p-3 text-primary-foreground">
            <p className="font-bold">{z}</p>
            <p className="text-sm opacity-85">{activas.filter((r) => r.zona_recogida === z).map((r) => `${r.nombre_caminante} (${r.lugares})`).join(" · ")}</p>
          </div>
        ))}
        {data.paquetes.length > 0 && (
          <div className="rounded-md bg-secondary p-3 text-secondary-foreground">
            <p className="font-bold">Reparto</p>
            <p className="text-sm">{data.paquetes.map((p) => `${p.cantidad} × ${p.tipo} → ${p.punto_entrega}`).join(" · ")}</p>
          </div>
        )}
      </section>

      {!prop && data.publicadas.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl">Hojas publicadas</h2>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            {data.publicadas.map((h) => (
              <div key={h.id} className="hoja rounded-md p-4">
                <p className="font-bold">{veh(h.vehiculo_id).nombre} · chofer {h.conductor_guia ? `${nombre(h.guia_ids[0] ?? null)} (guía)` : nombre(h.chofer_id)}</p>
                <p>Sale de la base <b>{h.hora_salida_base.slice(0, 5)}</b> · {h.km_total} km {h.cerrada && "· cerrada"}</p>
                <Link to="/chofer/$hojaId" params={{ hojaId: h.id }} className="text-sm font-semibold text-primary">Ver hoja</Link>
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm text-muted-foreground">Podés volver a proponer y publicar para reemplazarlas.</p>
        </section>
      )}
      {!prop && !data.publicadas.length && <div className="mt-8"><Vacio titulo="Sin rutas todavía" texto={activas.length ? "Tocá «Proponer rutas» para armar las hojas." : "No hay reservas activas para esta fecha."} /></div>}

      {prop && (
        <section className="mt-8 space-y-4">
          {faltantes.length > 0 && (
            <div role="alert" className="rounded-md border-2 border-destructive bg-destructive/10 p-4">
              <p className="font-display text-lg text-destructive">Falta la distancia de {faltantes.length === 1 ? "un tramo" : `${faltantes.length} tramos`} en la tabla</p>
              <ul className="mt-1 list-disc pl-5 text-sm">{faltantes.map((f) => <li key={f}><b>{f}</b>: se tomó como 0 min y 0 km, así que horarios, km y costo pueden estar mal.</li>)}</ul>
              <p className="mt-2 text-sm">Cargá el dato en Catálogos y volvé a proponer, o confirmalo para publicar igual.</p>
              <label className="mt-3 flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={distConfirmada} onChange={(e) => setDistConfirmada(e.target.checked)} /> Revisé las distancias faltantes y quiero publicar igual</label>
            </div>
          )}
          {[...prop.rechazos, ...prop.avisos].map((m, i) => (
            <p key={i} className={cn("rounded-sm px-4 py-2 text-sm font-semibold", m.includes("ripio") || m.includes("bloqueado") ? "bg-destructive text-destructive-foreground" : "bg-secondary/30")}>{m}</p>
          ))}
          {prop.sinAsignar.map((s) => <p key={s.reserva.id} className="rounded-sm bg-destructive px-4 py-2 text-sm text-destructive-foreground">Sin lugar: {s.reserva.nombre_caminante} ({s.reserva.lugares}) — {s.motivo}</p>)}
          <div className="flex flex-wrap items-center gap-4 rounded-md alto-contraste p-4">
            <p className="text-lg">Hacen falta <b className="text-secondary">{prop.hojas.length}</b> vehículo(s) · {prop.guias_necesarios} guía(s) · primera salida de la base <b className="font-display text-2xl text-secondary">{temprano}</b></p>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {prop.hojas.map((h, i) => {
              const v = veh(h.vehiculo_id);
              return (
                <article key={i} className="hoja rounded-md p-5">
                  <div className="flex items-center justify-between gap-2">
                    <select value={h.vehiculo_id} onChange={(e) => actualizarHoja(i, (x) => ({ ...x, vehiculo_id: e.target.value }))} className="rounded-sm border border-input bg-background px-2 py-1 font-display">
                      {disponibles.map((d) => <option key={d.id} value={d.id} disabled={prop.hojas.some((o, j) => j !== i && o.vehiculo_id === d.id)}>{d.nombre}{d.es_4x4 ? " · 4x4" : ""}</option>)}
                    </select>
                    <span className="text-sm">{h.km_total} km · {ars(h.km_total * v.costo_km)}</span>
                  </div>
                  <p className="mt-2 text-sm">Chofer: <b>{h.conductor_guia ? `${nombre(h.guia_ids[0] ?? null)} (guía que conduce)` : nombre(h.chofer_id)}</b> · Guía: {h.guia_ids.map(nombre).join(", ") || "—"}</p>
                  <div className="mt-3 space-y-2">
                    <Barra etiqueta="Asientos" valor={h.personas} max={v.asientos} unidad="" />
                    <Barra etiqueta="Peso" valor={h.kg} max={v.carga_max} unidad="kg" />
                  </div>
                  {!v.es_4x4 && rutaExige4x4(salida, data.zonas, h.paradas) && <p className="mt-3 rounded-sm bg-destructive px-3 py-2 font-bold text-destructive-foreground">{MSG_RIPIO}</p>}
                  {h.avisos.filter((a) => !a.startsWith(MSG_RIPIO)).map((a, k) => <p key={k} className="mt-2 text-sm font-semibold text-destructive">{a}</p>)}
                  <ol className="mt-4 space-y-2">
                    <li className="flex gap-3 px-3 text-sm"><span className="font-display w-14 text-lg text-secondary">{h.hora_salida_base}</span><b className="self-center">Sale de la base · {BASE}</b></li>
                    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd(i)}>
                      <SortableContext items={h.paradas.map((_, k) => `p${i}-${k}`)} strategy={verticalListSortingStrategy}>
                        {h.paradas.map((p, k) => <ParadaItem key={`p${i}-${k}`} id={`p${i}-${k}`} p={p} />)}
                      </SortableContext>
                    </DndContext>
                    <li className="flex gap-3 px-3 text-sm"><span className="font-display w-14 text-lg text-primary">{h.hora_llegada}</span><b className="self-center">Llega a {salida.punto_inicio}</b></li>
                  </ol>
                  <a className="mt-4 inline-block text-sm font-semibold text-primary" target="_blank" rel="noreferrer"
                    href={whatsappUrl(`Hoja de ruta ${fechaLarga(fecha.fecha)} – ${v.nombre}\nSalida base ${h.hora_salida_base}\n${h.paradas.map((p) => `${p.hora} ${p.tipo === "entrega" ? "Entrega" : "Recoger"} ${p.zona}: ${p.etiqueta}`).join("\n")}\nLlegada ${h.hora_llegada} a ${salida.punto_inicio}`)}>Compartir por WhatsApp</a>
                </article>
              );
            })}
          </div>
          {margen && (
            <div className="rounded-md bg-primary p-5 text-primary-foreground">
              <h3 className="text-lg">Margen estimado</h3>
              <p className="mt-1 text-sm opacity-85">Ingresos {ars(margen.ingresos)} − km {ars(margen.km)} − viáticos {ars(margen.viatico)} − paquetes {ars(margen.paquetes)} − honorario 12% {ars(margen.honorario)}</p>
              <p className="font-display mt-2 text-3xl">{ars(margen.margen)}</p>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setProp(null)}>Descartar</Button>
            <Button onClick={publicar} disabled={publicando || !prop.hojas.length || (faltantes.length > 0 && !distConfirmada)} size="lg">{publicando ? "Publicando…" : "Publicar"}</Button>
          </div>
        </section>
      )}
    </main>
  );
}
