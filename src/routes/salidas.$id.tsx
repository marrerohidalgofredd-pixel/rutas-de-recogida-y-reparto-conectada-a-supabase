import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { EstadoBadge, Vacio } from "@/components/estado-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ars, senaMinima } from "@/lib/planner";
import { descargarIcs, fechaLarga, operar, whatsappUrl } from "@/lib/acciones";
import { yoQuery } from "@/lib/session";

const salidaQuery = (id: string) =>
  queryOptions({
    queryKey: ["salida", id],
    queryFn: async () => {
      const [{ data: s, error }, { data: zonas }] = await Promise.all([
        supabase.from("salidas").select("*, fechas(id,fecha,estado,lugares_restantes)").eq("id", id).maybeSingle(),
        supabase.from("zonas").select("nombre,ripio").order("nombre"),
      ]);
      if (error) throw error;
      if (!s) return null;
      const hoy = new Date().toISOString().slice(0, 10);
      return { ...s, fechas: (s.fechas ?? []).filter((f) => f.fecha >= hoy).sort((a, b) => a.fecha.localeCompare(b.fecha)), zonas: zonas ?? [] };
    },
  });

export const Route = createFileRoute("/salidas/$id")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(salidaQuery(params.id)),
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData ? `${loaderData.nombre} — Champaquí Adventure` : "Salida — Champaquí Adventure" },
      { name: "description", content: loaderData?.descripcion ?? "Salida de trekking serrano." },
      { property: "og:title", content: loaderData?.nombre ?? "Salida de trekking" },
      { property: "og:description", content: loaderData?.descripcion ?? "Salida de trekking serrano." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Detalle,
  errorComponent: ({ error }) => <div className="p-8">Error: {(error as Error).message}</div>,
  notFoundComponent: () => <div className="p-8">Salida no encontrada.</div>,
});

function Detalle() {
  const { id } = Route.useParams();
  const { data: s } = useSuspenseQuery(salidaQuery(id));
  const { data: yo } = useQuery(yoQuery);
  const qc = useQueryClient();
  const [fechaId, setFechaId] = useState<string>("");
  const [zona, setZona] = useState("Villa General Belgrano");
  const [lugares, setLugares] = useState(1);
  const [nombre, setNombre] = useState("");
  const [tel, setTel] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [listo, setListo] = useState<null | { fecha: string; lugares: number }>(null);

  if (!s) return <main className="mx-auto max-w-3xl p-8"><Vacio titulo="Salida no encontrada" texto="Puede que se haya dado de baja." /></main>;
  const abiertas = s.fechas.filter((f) => f.estado === "Abierta" || f.estado === "En riesgo");
  const fecha = s.fechas.find((f) => f.id === fechaId);
  const PUNTOS_ENTREGA = ["Puesto Moisés López", "Refugio base del Champaquí", "Mirador de Yatán"];
  const zonasRecogida = s.zonas.filter((z) => !z.ripio && !PUNTOS_ENTREGA.includes(z.nombre));

  const reservar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fecha) return;
    setEnviando(true);
    try {
      await operar("crear_reserva", { p_fecha: fecha.id, p_zona: zona, p_lugares: lugares, p_nombre: nombre || yo?.nombre || "", p_telefono: tel });
      setListo({ fecha: fecha.fecha, lugares });
      qc.invalidateQueries({ queryKey: ["salida", id] });
      qc.invalidateQueries({ queryKey: ["catalogo"] });
    } catch { /* el error ya se muestra */ } finally { setEnviando(false); }
  };

  const textoWsp = listo ? `Reservé ${listo.lugares} lugar(es) para "${s.nombre}" el ${fechaLarga(listo.fecha)}. Me buscan por ${zona}. Seña para confirmar: ${ars(senaMinima(listo.lugares, Number(s.precio)))}.` : "";

  return (
    <main className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-[1.3fr_1fr]">
      <section>
        <Link to="/" className="text-sm font-semibold text-primary">← Todas las salidas</Link>
        <h1 className="mt-3 text-4xl">{s.nombre}</h1>
        <p className="mt-3 text-lg text-muted-foreground">{s.descripcion}</p>
        <dl className="mt-6 grid grid-cols-2 gap-4 rounded-md bg-primary p-5 text-primary-foreground sm:grid-cols-4">
          <div><dt className="text-xs uppercase opacity-75">Nivel</dt><dd className="font-display text-lg">{s.nivel}</dd></div>
          <div><dt className="text-xs uppercase opacity-75">Duración</dt><dd className="font-display text-lg">{s.duracion_dias > 1 ? `${s.duracion_dias} días` : `${s.duracion_horas} h`}</dd></div>
          <div><dt className="text-xs uppercase opacity-75">Inicio</dt><dd className="font-display text-lg">{s.hora_inicio.slice(0, 5)}</dd></div>
          <div><dt className="text-xs uppercase opacity-75">Precio</dt><dd className="font-display text-lg">{ars(Number(s.precio))}</dd></div>
        </dl>
        <p className="mt-4 text-sm text-muted-foreground">Punto de inicio: {s.punto_inicio}. Cupo {s.cupo}, mínimo {s.minimo} para salir. Seña del 30% para confirmar; la reserva pendiente retiene tus lugares 24 h. Cancelando con menos de 48 h se pierde la seña.</p>
        <h2 className="mt-8 text-xl">Fechas</h2>
        {s.fechas.length === 0 ? <p className="mt-2 text-muted-foreground">No hay fechas publicadas.</p> : (
          <ul className="mt-3 divide-y divide-border rounded-md border border-border bg-card">
            {s.fechas.map((f) => (
              <li key={f.id} className="flex items-center justify-between px-4 py-3">
                <span className="capitalize">{fechaLarga(f.fecha)}</span>
                <span className="flex items-center gap-3 text-sm">quedan {f.lugares_restantes} <EstadoBadge estado={f.estado} /></span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <aside className="hoja h-fit rounded-md p-6">
        {listo ? (
          <div>
            <EstadoBadge estado="Pendiente" />
            <h2 className="mt-3 text-2xl">¡Reserva registrada!</h2>
            <p className="mt-2">Retenemos tus {listo.lugares} lugar(es) por 24 h. Transferí la seña de <b>{ars(senaMinima(listo.lugares, Number(s.precio)))}</b> y coordinación la marca a mano.</p>
            <div className="mt-5 flex flex-col gap-2">
              <a href={whatsappUrl(textoWsp)} target="_blank" rel="noreferrer" className="rounded-sm bg-primary px-4 py-2 text-center font-bold text-primary-foreground">Compartir por WhatsApp</a>
              <Button variant="outline" onClick={() => descargarIcs({ titulo: s.nombre, fecha: listo.fecha, hora: s.hora_inicio, horas: Number(s.duracion_horas), lugar: s.punto_inicio, descripcion: `Recogida en ${zona}` })}>Agregar al calendario (.ics)</Button>
              <Link to="/mis-reservas" className="text-center text-sm font-semibold text-primary">Ver mis reservas</Link>
            </div>
          </div>
        ) : !yo ? (
          <div>
            <h2 className="text-2xl">Reservá tu lugar</h2>
            <p className="mt-2 text-muted-foreground">Ingresá para reservar y seguir el estado de tu reserva.</p>
            <Link to="/auth" className="mt-4 inline-block rounded-sm bg-secondary px-5 py-2.5 font-bold text-secondary-foreground">Ingresar para reservar</Link>
          </div>
        ) : yo.rol !== "caminante" ? (
          <p className="text-muted-foreground">Las reservas se hacen con una cuenta de caminante.</p>
        ) : abiertas.length === 0 ? (
          <Vacio titulo="Sin fechas abiertas" texto="Volvé a mirar en unos días." />
        ) : (
          <form onSubmit={reservar} className="space-y-4">
            <h2 className="text-2xl">Reservá tu lugar</h2>
            <div>
              <Label>Fecha</Label>
              <select required value={fechaId} onChange={(e) => setFechaId(e.target.value)} className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2">
                <option value="">Elegí una fecha</option>
                {abiertas.map((f) => <option key={f.id} value={f.id}>{fechaLarga(f.fecha)} · quedan {f.lugares_restantes}</option>)}
              </select>
            </div>
            <div>
              <Label>¿Dónde te buscamos?</Label>
              <select value={zona} onChange={(e) => setZona(e.target.value)} className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2">
                {zonasRecogida.map((z) => <option key={z.nombre}>{z.nombre}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Lugares</Label><Input type="number" min={1} max={fecha?.lugares_restantes ?? 8} value={lugares} onChange={(e) => setLugares(Number(e.target.value))} /></div>
              <div><Label>Teléfono</Label><Input value={tel} onChange={(e) => setTel(e.target.value)} placeholder="3546 ..." /></div>
            </div>
            <div><Label>Nombre del grupo</Label><Input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder={yo.nombre} /></div>
            {fecha && <p className="text-sm">Total {ars(lugares * Number(s.precio))} · seña {ars(senaMinima(lugares, Number(s.precio)))}</p>}
            <Button type="submit" disabled={enviando || !fecha} className="w-full">{enviando ? "Reservando…" : "Reservar"}</Button>
          </form>
        )}
      </aside>
    </main>
  );
}
