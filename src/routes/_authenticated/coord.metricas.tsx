import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SoloRol } from "@/components/solo-rol";
import { EstadoBadge, Vacio } from "@/components/estado-badge";
import { ars, calcularMargen } from "@/lib/planner";
import { fechaLarga } from "@/lib/acciones";

export const Route = createFileRoute("/_authenticated/coord/metricas")({
  head: () => ({ meta: [{ title: "Métricas — Champaquí Adventure" }, { name: "description", content: "Ocupación, margen y kilómetros por salida." }, { property: "og:title", content: "Métricas" }, { property: "og:description", content: "Ocupación y margen." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => <SoloRol roles={["coordinacion"]}><Metricas /></SoloRol>,
});

function Metricas() {
  const { data, isLoading } = useQuery({
    queryKey: ["metricas"],
    queryFn: async () => {
      const [f, p] = await Promise.all([
        supabase.from("fechas").select("id, fecha, estado, salidas(nombre, precio, cupo, duracion_dias), reservas(lugares, estado), hojas_ruta(km_total, minutos_volante, guia_ids, vehiculos(costo_km))").order("fecha"),
        supabase.from("paquetes").select("fecha_id, costo"),
      ]);
      return (f.data ?? []).map((x) => {
        const s = x.salidas!;
        const conf = x.reservas.filter((r) => ["Confirmada", "Recogida", "Completada", "Ausente"].includes(r.estado)).reduce((a, r) => a + r.lugares, 0);
        const m = calcularMargen({
          ingresos: conf * Number(s.precio),
          hojas: x.hojas_ruta.map((h) => ({ km_total: Number(h.km_total), costo_km: Number(h.vehiculos?.costo_km ?? 0) })),
          guias: new Set(x.hojas_ruta.flatMap((h) => h.guia_ids)).size, dias: s.duracion_dias,
          costoPaquetes: (p.data ?? []).filter((q) => q.fecha_id === x.id).reduce((a, q) => a + Number(q.costo), 0),
        });
        const aus = x.reservas.filter((r) => r.estado === "Ausente").reduce((a, r) => a + r.lugares, 0);
        const vol = x.hojas_ruta.reduce((a, h) => a + h.minutos_volante, 0);
        return { ...x, conf, m, aus, vol, km: x.hojas_ruta.reduce((a, h) => a + Number(h.km_total), 0) };
      });
    },
  });
  if (isLoading) return <p className="p-8">Cargando…</p>;
  const tot = (data ?? []).reduce((a, x) => ({ ing: a.ing + x.m.ingresos, mar: a.mar + x.m.margen, km: a.km + x.km, pas: a.pas + x.conf, vol: a.vol + x.vol, aus: a.aus + x.aus, sus: a.sus + (x.estado === "Suspendida" ? 1 : 0) }), { ing: 0, mar: 0, km: 0, pas: 0, vol: 0, aus: 0, sus: 0 });
  const hs = (m: number) => `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min`;
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl">Métricas</h1>
      <div className="mt-6 grid gap-3 grid-cols-2 md:grid-cols-4">
        {[["Caminantes confirmados", String(tot.pas)], ["Ingresos", ars(tot.ing)], ["Margen", ars(tot.mar)], ["Km planificados", String(Math.round(tot.km))], ["Horas de volante", hs(tot.vol)], ["Ausencias", String(tot.aus)], ["Suspensiones", String(tot.sus)]].map(([k, v], i) => (
          <div key={k} className={i % 2 ? "rounded-md bg-secondary p-4 text-secondary-foreground" : "rounded-md bg-primary p-4 text-primary-foreground"}><p className="text-sm opacity-85">{k}</p><p className="font-display text-2xl">{v}</p></div>
        ))}
      </div>
      {!data?.length ? <div className="mt-6"><Vacio titulo="Sin datos" texto="Todavía no hay fechas." /></div> : (
        <table className="hoja mt-6 w-full rounded-md text-sm">
          <thead><tr className="text-left"><th className="p-3">Fecha</th><th>Salida</th><th>Estado</th><th>Ocupación</th><th>Km</th><th>Volante</th><th>Ausencias</th><th className="pr-3 text-right">Margen</th></tr></thead>
          <tbody>
            {data.map((x) => (
              <tr key={x.id} className="border-t border-border">
                <td className="p-3 capitalize">{fechaLarga(x.fecha)}</td><td>{x.salidas!.nombre}</td><td><EstadoBadge estado={x.estado} /></td>
                <td>{x.conf}/{x.salidas!.cupo}</td><td>{Math.round(x.km)}</td><td>{x.vol ? hs(x.vol) : "—"}</td><td>{x.aus}</td>
                <td className={`pr-3 text-right font-bold ${x.m.margen < 0 ? "text-destructive" : ""}`}>{ars(x.m.margen)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="mt-3 text-xs text-muted-foreground">Margen = ingresos − km × costo − $40.000 por guía y día − paquetes − 12% de honorario.</p>
    </main>
  );
}
