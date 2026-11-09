import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { SoloRol } from "@/components/solo-rol";
import { cargarHojas } from "@/lib/hojas";
import { fechaLarga, operar } from "@/lib/acciones";

export const Route = createFileRoute("/_authenticated/guia")({
  head: () => ({ meta: [{ title: "Mis salidas — Guía — Champaquí Adventure" }, { name: "description", content: "Lista de pasajeros y cierre de salida." }, { property: "og:title", content: "Mis salidas (guía)" }, { property: "og:description", content: "Pasajeros y cierre." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => <SoloRol roles={["guia", "coordinacion"]}><Guia /></SoloRol>,
});

function Guia() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["hojas-guia"], queryFn: () => cargarHojas({}) });
  if (isLoading) return <main className="alto-contraste min-h-screen p-8 text-xl">Cargando…</main>;
  const porFecha = new Map<string, NonNullable<typeof data>["hojas"]>();
  for (const h of data?.hojas ?? []) porFecha.set(h.fecha_id, [...(porFecha.get(h.fecha_id) ?? []), h]);
  const cerrar = async (fid: string) => {
    if (!confirm("¿Registrar el cierre? Se suman los km a los vehículos.")) return;
    try { await operar("registrar_cierre", { p_fecha: fid }); qc.invalidateQueries(); } catch { /* toast */ }
  };
  return (
    <main className="alto-contraste min-h-screen px-4 py-8">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-3xl">Mis salidas</h1>
        {porFecha.size === 0 && <div className="mt-6 rounded-md border-2 border-paper p-8 text-center text-xl">No tenés salidas asignadas.</div>}
        {[...porFecha.entries()].map(([fid, hojas]) => {
          const f = hojas[0].fechas!;
          const ids = hojas.flatMap((h) => h.paradas.flatMap((p) => p.reserva_ids));
          const pas = data!.reservas.filter((r) => ids.includes(r.id));
          const subieron = pas.filter((r) => r.estado === "Recogida" || r.estado === "Completada").reduce((s, r) => s + r.lugares, 0);
          const faltaron = pas.filter((r) => r.estado === "Ausente").reduce((s, r) => s + r.lugares, 0);
          return (
            <section key={fid} className="mt-6 rounded-md border-2 border-paper p-5">
              <p className="text-lg capitalize opacity-80">{fechaLarga(f.fecha)} · {f.estado}</p>
              <h2 className="text-2xl">{f.salidas!.nombre}</h2>
              <p className="mt-2 text-xl">Subieron <b className="text-secondary">{subieron}</b> · faltaron <b className="text-destructive">{faltaron}</b> · total {pas.reduce((s, r) => s + r.lugares, 0)}</p>
              <ul className="mt-4 space-y-2">
                {pas.map((r) => (
                  <li key={r.id} className="flex items-center justify-between rounded-sm bg-sidebar-accent px-3 py-3 text-xl">
                    <span>{r.nombre_caminante} ({r.lugares}) <span className="block text-base opacity-75">{r.zona_recogida}</span></span>
                    <span className={`font-bold ${r.estado === "Ausente" ? "text-destructive" : r.estado === "Recogida" || r.estado === "Completada" ? "text-secondary" : ""}`}>
                      {r.estado === "Recogida" || r.estado === "Completada" ? "Subió" : r.estado === "Ausente" ? "Faltó" : "Esperando"}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap gap-3">
                {hojas.map((h) => <Link key={h.id} to="/chofer/$hojaId" params={{ hojaId: h.id }} className="rounded-md border-2 border-paper px-4 py-2 text-lg">Hoja {h.vehiculos!.nombre}</Link>)}
                {f.estado !== "Realizada" && <button onClick={() => cerrar(fid)} className="rounded-md bg-secondary px-5 py-3 text-xl font-bold text-secondary-foreground">Registrar cierre</button>}
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
