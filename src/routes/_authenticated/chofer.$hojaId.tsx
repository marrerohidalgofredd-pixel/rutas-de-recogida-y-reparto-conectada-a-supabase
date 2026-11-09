import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { SoloRol } from "@/components/solo-rol";
import { cargarHojas } from "@/lib/hojas";
import { fechaLarga, operar } from "@/lib/acciones";
import { BASE } from "@/lib/planner";

export const Route = createFileRoute("/_authenticated/chofer/$hojaId")({
  head: () => ({ meta: [{ title: "Hoja de ruta — Champaquí Adventure" }, { name: "description", content: "Paradas, horarios y pasajeros." }, { property: "og:title", content: "Hoja de ruta" }, { property: "og:description", content: "Paradas y horarios." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => <SoloRol roles={["chofer", "coordinacion", "guia"]}><Hoja /></SoloRol>,
});

function Hoja() {
  const { hojaId } = Route.useParams();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["hoja", hojaId], queryFn: () => cargarHojas({ id: hojaId }) });
  if (isLoading) return <main className="alto-contraste min-h-screen p-8 text-xl">Cargando…</main>;
  const h = data?.hojas[0];
  if (!h) return <main className="alto-contraste min-h-screen p-8 text-xl">Hoja no encontrada.</main>;
  const res = (id: string) => data!.reservas.find((r) => r.id === id);
  const marcar = async (rid: string, estado: "Recogida" | "Ausente") => {
    try { await operar("marcar_parada", { p_hoja: h.id, p_reserva: rid, p_estado: estado }, null); qc.invalidateQueries({ queryKey: ["hoja", hojaId] }); } catch { /* toast */ }
  };
  return (
    <main className="alto-contraste min-h-screen px-4 py-6">
      <div className="mx-auto max-w-2xl">
        <Link to="/chofer" className="text-lg underline">← Mis hojas</Link>
        <p className="mt-4 text-lg capitalize opacity-80">{fechaLarga(h.fechas!.fecha)} · {h.vehiculos!.nombre}</p>
        <h1 className="text-3xl">{h.fechas!.salidas!.nombre}</h1>
        <p className="mt-2 text-lg">Guía: {data!.guias.filter((g) => h.guia_ids.includes(g.id)).map((g) => g.nombre).join(", ") || "—"}{h.conductor_guia && " (conduce)"}</p>
        <ol className="mt-6 space-y-4">
          <li className="rounded-md bg-secondary p-4 text-secondary-foreground">
            <p className="text-4xl font-display">{h.hora_salida_base.slice(0, 5)}</p>
            <p className="text-xl font-bold">Salida de la base · {BASE}</p>
          </li>
          {h.paradas.map((p, i) => (
            <li key={i} className="rounded-md border-2 border-paper p-4">
              <p className="text-4xl font-display">{p.hora}</p>
              <p className="text-2xl font-bold">{p.tipo === "entrega" ? "Entregar en " : "Recoger en "}{p.zona}</p>
              {p.tipo === "entrega" && <p className="mt-1 text-xl">{p.etiqueta} · {p.kg} kg</p>}
              {p.reserva_ids.map((rid) => {
                const r = res(rid); if (!r) return null;
                return (
                  <div key={rid} className="mt-3 rounded-sm bg-sidebar-accent p-3">
                    <p className="text-xl font-bold">{r.nombre_caminante} · {r.lugares} persona(s)</p>
                    {r.telefono && <a href={`tel:${r.telefono}`} className="text-lg underline">{r.telefono}</a>}
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      <button onClick={() => marcar(rid, "Recogida")} disabled={h.cerrada}
                        className={`rounded-md py-4 text-xl font-bold ${r.estado === "Recogida" ? "bg-primary text-primary-foreground ring-4 ring-paper" : "bg-paper text-ink"}`}>
                        {r.estado === "Recogida" ? "✓ Recogida" : "Marcar recogida"}
                      </button>
                      <button onClick={() => marcar(rid, "Ausente")} disabled={h.cerrada}
                        className={`rounded-md py-4 text-xl font-bold ${r.estado === "Ausente" ? "bg-destructive text-destructive-foreground ring-4 ring-paper" : "border-2 border-paper"}`}>
                        {r.estado === "Ausente" ? "✗ Ausente" : "Ausente"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </li>
          ))}
          <li className="rounded-md bg-primary p-4 text-primary-foreground">
            <p className="text-4xl font-display">{(() => { const [a, b] = h.fechas!.salidas!.hora_inicio.split(":").map(Number); const m = a * 60 + b - 20; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; })()}</p>
            <p className="text-xl font-bold">Llegada a {h.fechas!.salidas!.punto_inicio} (20 min antes del inicio)</p>
          </li>
        </ol>
        <p className="mt-6 text-lg opacity-80">{h.km_total} km del día · {Math.round(h.minutos_volante / 6) / 10} h de volante</p>
      </div>
    </main>
  );
}
