import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SoloRol } from "@/components/solo-rol";
import { EstadoBadge, Vacio } from "@/components/estado-badge";
import { Button } from "@/components/ui/button";
import { ars, senaMinima } from "@/lib/planner";
import { descargarIcs, fechaLarga, operar, whatsappUrl } from "@/lib/acciones";

export const Route = createFileRoute("/_authenticated/mis-reservas")({
  head: () => ({ meta: [{ title: "Mis reservas — Champaquí Adventure" }, { name: "description", content: "Estado de tus reservas." }, { property: "og:title", content: "Mis reservas" }, { property: "og:description", content: "Estado de tus reservas." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => <SoloRol roles={["caminante"]}><MisReservas /></SoloRol>,
});

function MisReservas() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["mis-reservas"],
    queryFn: async () => {
      await supabase.rpc("refrescar_estados");
      const { data: u } = await supabase.auth.getUser();
      const { data, error } = await supabase.from("reservas")
        .select("*, fechas(fecha, estado, salidas(nombre, precio, hora_inicio, duracion_horas, punto_inicio))")
        .eq("caminante_id", u.user!.id).order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  const cancelar = async (id: string) => {
    if (!confirm("¿Cancelar la reserva? Con menos de 48 h de anticipación se pierde la seña.")) return;
    try { await operar("cancelar_reserva", { p_reserva: id }); qc.invalidateQueries({ queryKey: ["mis-reservas"] }); } catch { /* toast */ }
  };
  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl">Mis reservas</h1>
      <div className="mt-6 space-y-4">
        {isLoading ? <p>Cargando…</p> : !data?.length ? (
          <Vacio titulo="Todavía no reservaste" texto="Elegí una salida del catálogo para empezar." />
        ) : data.map((r) => {
          const f = r.fechas!; const s = f.salidas!;
          const total = r.lugares * Number(s.precio);
          return (
            <article key={r.id} className="hoja rounded-md p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl">{s.nombre}</h2><EstadoBadge estado={r.estado} />
              </div>
              <p className="mt-1 capitalize text-muted-foreground">{fechaLarga(f.fecha)} · inicio {s.hora_inicio.slice(0, 5)} · recogida en {r.zona_recogida}</p>
              <p className="mt-2 text-sm">{r.lugares} lugar(es) · total {ars(total)} · seña registrada {ars(Number(r.sena))}{Number(r.saldo_favor) > 0 && <> · saldo a favor {ars(Number(r.saldo_favor))}</>}</p>
              {r.estado === "Pendiente" && r.retiene_hasta && (
                <p className="mt-2 rounded-sm bg-secondary/25 p-2 text-sm">Lugares retenidos hasta {new Date(r.retiene_hasta).toLocaleString("es-AR")}. Seña para confirmar: <b>{ars(senaMinima(r.lugares, Number(s.precio)))}</b>.</p>
              )}
              {r.estado === "Vencida" && <p className="mt-2 text-sm text-muted-foreground">La retención venció y los lugares se liberaron.</p>}
              {r.estado === "Reubicar" && <p className="mt-2 text-sm text-destructive">La fecha se suspendió. Coordinación te contactará para reubicarte; tu seña queda a favor.</p>}
              <div className="mt-4 flex flex-wrap gap-2">
                <a className="rounded-sm bg-primary px-3 py-1.5 text-sm font-bold text-primary-foreground" target="_blank" rel="noreferrer"
                  href={whatsappUrl(`Mi reserva en "${s.nombre}" (${fechaLarga(f.fecha)}): ${r.lugares} lugar(es), recogida en ${r.zona_recogida}. Estado: ${r.estado}.`)}>WhatsApp</a>
                <Button size="sm" variant="outline" onClick={() => descargarIcs({ titulo: s.nombre, fecha: f.fecha, hora: s.hora_inicio, horas: Number(s.duracion_horas), lugar: s.punto_inicio, descripcion: `Recogida en ${r.zona_recogida}` })}>.ics</Button>
                {["Pendiente", "Confirmada", "Reubicar"].includes(r.estado) && <Button size="sm" variant="destructive" onClick={() => cancelar(r.id)}>Cancelar</Button>}
              </div>
            </article>
          );
        })}
      </div>
      <Link to="/" className="mt-6 inline-block font-semibold text-primary">Ver salidas</Link>
    </main>
  );
}
