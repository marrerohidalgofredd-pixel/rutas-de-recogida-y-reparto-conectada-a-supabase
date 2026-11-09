import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SoloRol } from "@/components/solo-rol";
import { EstadoBadge, Vacio } from "@/components/estado-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ars, senaMinima } from "@/lib/planner";
import { fechaLarga, operar } from "@/lib/acciones";

export const Route = createFileRoute("/_authenticated/coord/reservas")({
  head: () => ({ meta: [{ title: "Reservas y señas — Champaquí Adventure" }, { name: "description", content: "Gestión de reservas y señas." }, { property: "og:title", content: "Reservas y señas" }, { property: "og:description", content: "Gestión de reservas." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => <SoloRol roles={["coordinacion"]}><Reservas /></SoloRol>,
});

function Reservas() {
  const qc = useQueryClient();
  const [filtro, setFiltro] = useState("activas");
  const [montos, setMontos] = useState<Record<string, string>>({});
  const { data, isLoading } = useQuery({
    queryKey: ["coord-reservas"],
    queryFn: async () => {
      await supabase.rpc("refrescar_estados");
      const { data, error } = await supabase.from("reservas").select("*, fechas(fecha, salidas(nombre, precio))").order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  const lista = (data ?? []).filter((r) => filtro === "todas" || (filtro === "activas" ? ["Pendiente", "Confirmada", "Reubicar"].includes(r.estado) : r.estado === filtro));
  const refrescar = () => qc.invalidateQueries({ queryKey: ["coord-reservas"] });
  const sena = async (id: string, monto: number) => { try { await operar("registrar_sena", { p_reserva: id, p_monto: monto }); setMontos((m) => ({ ...m, [id]: "" })); refrescar(); } catch { /* toast */ } };
  const cancelar = async (id: string) => { if (!confirm("¿Cancelar esta reserva?")) return; try { await operar("cancelar_reserva", { p_reserva: id }); refrescar(); } catch { /* toast */ } };
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Reservas y señas</h1>
        <select value={filtro} onChange={(e) => setFiltro(e.target.value)} className="rounded-sm border border-input bg-background px-3 py-2">
          {["activas", "Pendiente", "Confirmada", "Reubicar", "Vencida", "Cancelada", "todas"].map((x) => <option key={x}>{x}</option>)}
        </select>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">La seña se cobra por fuera y se marca a mano. Con el 30% la reserva pasa a Confirmada.</p>
      <div className="mt-6 space-y-3">
        {isLoading ? <p>Cargando…</p> : !lista.length ? <Vacio titulo="No hay reservas" texto="Probá con otro filtro." /> : lista.map((r) => {
          const precio = Number(r.fechas!.salidas!.precio);
          const min = senaMinima(r.lugares, precio);
          const falta = Math.max(0, min - Number(r.sena));
          return (
            <article key={r.id} className="hoja grid gap-3 rounded-md p-4 md:grid-cols-[2fr_1fr_1.4fr] md:items-center">
              <div>
                <div className="flex items-center gap-2"><b>{r.nombre_caminante}</b><EstadoBadge estado={r.estado} /></div>
                <p className="text-sm capitalize text-muted-foreground">{r.fechas!.salidas!.nombre} · {fechaLarga(r.fechas!.fecha)} · {r.zona_recogida} · {r.lugares} lugar(es)</p>
              </div>
              <p className="text-sm">Seña {ars(Number(r.sena))} de {ars(min)}{Number(r.saldo_favor) > 0 && <><br />Saldo a favor {ars(Number(r.saldo_favor))}</>}</p>
              <div className="flex flex-wrap gap-2">
                {["Pendiente", "Confirmada"].includes(r.estado) && (
                  <>
                    <Input className="w-28" type="number" placeholder={String(falta || "")} value={montos[r.id] ?? ""} onChange={(e) => setMontos((m) => ({ ...m, [r.id]: e.target.value }))} />
                    <Button size="sm" onClick={() => sena(r.id, Number(montos[r.id] || falta))} disabled={!Number(montos[r.id] || falta)}>Registrar seña</Button>
                  </>
                )}
                {["Pendiente", "Confirmada", "Reubicar"].includes(r.estado) && <Button size="sm" variant="outline" onClick={() => cancelar(r.id)}>Cancelar</Button>}
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
