import { toast } from "sonner";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SoloRol } from "@/components/solo-rol";
import { EstadoBadge, Vacio } from "@/components/estado-badge";
import { Button } from "@/components/ui/button";
import { fechaLarga, operar } from "@/lib/acciones";

export const Route = createFileRoute("/_authenticated/coord/")({
  head: () => ({ meta: [{ title: "Calendario — Coordinación — Champaquí Adventure" }, { name: "description", content: "Fechas, cupos y planificación." }, { property: "og:title", content: "Calendario de coordinación" }, { property: "og:description", content: "Fechas y planificación." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => <SoloRol roles={["coordinacion"]}><Calendario /></SoloRol>,
});

const ESTADOS = [["Abierta", "Abierta"], ["En riesgo", "Pocos cupos"], ["Completa", "Completa"], ["Planificada", "Planificada"], ["En curso", "En curso"], ["Realizada", "Realizada"]] as const;

function Calendario() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["calendario"],
    queryFn: async () => {
      await supabase.rpc("refrescar_estados");
      const { data, error } = await supabase.from("fechas").select("*, salidas(nombre, cupo, minimo, nivel), reservas(lugares, estado)").order("fecha");
      if (error) throw error;
      return data ?? [];
    },
  });
  const suspender = async (id: string) => {
    if (!confirm("¿Suspender la fecha? Se liberan vehículos y personal y las reservas pasan a Reubicar.")) return;
    try { await operar("suspender_fecha", { p_fecha: id }); qc.invalidateQueries({ queryKey: ["calendario"] }); } catch { /* toast */ }
  };
  const cambiarEstado = async (id: string, estado: string) => {
    const { error } = await supabase.from("fechas").update({ estado }).eq("id", id);
    if (error) toast.error(error.message); else { toast.success("Estado actualizado"); qc.invalidateQueries({ queryKey: ["calendario"] }); }
  };
  const meses = new Map<string, NonNullable<typeof data>>();
  for (const f of data ?? []) { const k = f.fecha.slice(0, 7); meses.set(k, [...(meses.get(k) ?? []), f]); }
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl">Calendario de salidas</h1>
      {isLoading ? <p className="mt-6">Cargando…</p> : !data?.length ? <div className="mt-6"><Vacio titulo="Sin fechas" texto="Cargá fechas desde Catálogos." /></div> : (
        [...meses.entries()].map(([mes, fechas]) => (
          <section key={mes} className="mt-8">
            <h2 className="text-lg capitalize text-primary">{new Date(mes + "-15").toLocaleDateString("es-AR", { month: "long", year: "numeric" })}</h2>
            <div className="mt-3 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {fechas.map((f) => {
                const conf = f.reservas.filter((r) => r.estado === "Confirmada").reduce((s, r) => s + r.lugares, 0);
                const pend = f.reservas.filter((r) => r.estado === "Pendiente").reduce((s, r) => s + r.lugares, 0);
                return (
                  <article key={f.id} className="hoja rounded-md p-4">
                    <div className="flex items-center justify-between"><p className="text-sm capitalize text-muted-foreground">{fechaLarga(f.fecha)}</p><EstadoBadge estado={f.estado} /></div>
                    <h3 className="mt-1 text-lg">{f.salidas!.nombre}</h3>
                    <p className="text-sm">{conf} confirmados · {pend} pendientes · mínimo {f.salidas!.minimo} · quedan {f.lugares_restantes}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {f.estado !== "Suspendida" && (
                        <select aria-label="Cambiar estado" value={f.estado} onChange={(e) => cambiarEstado(f.id, e.target.value)} className="rounded-sm border border-input bg-background px-2 py-1 text-sm">
                          {ESTADOS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                        </select>
                      )}
                      <Button asChild size="sm"><Link to="/coord/fecha/$id" params={{ id: f.id }}>Planificar</Link></Button>
                      {!["Suspendida", "Realizada"].includes(f.estado) && <Button size="sm" variant="outline" onClick={() => suspender(f.id)}>Suspender</Button>}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))
      )}
    </main>
  );
}
