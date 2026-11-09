import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { EstadoBadge, Vacio } from "@/components/estado-badge";
import { ars } from "@/lib/planner";
import { fechaLarga } from "@/lib/acciones";

export const catalogoQuery = queryOptions({
  queryKey: ["catalogo"],
  queryFn: async () => {
    const hoy = new Date().toISOString().slice(0, 10);
    const { data, error } = await supabase
      .from("salidas")
      .select("id,nombre,descripcion,nivel,duracion_dias,duracion_horas,precio,cupo,hora_inicio,punto_inicio,exige_4x4, fechas(id,fecha,estado,lugares_restantes)")
      .order("nombre");
    if (error) throw error;
    return (data ?? []).map((s) => ({ ...s, fechas: (s.fechas ?? []).filter((f) => f.fecha >= hoy).sort((a, b) => a.fecha.localeCompare(b.fecha)) }));
  },
});

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Salidas de trekking serrano — Champaquí Adventure" },
      { name: "description", content: "Elegí tu salida al Champaquí, Villa Alpina o La Cumbrecita. Te buscamos por tu alojamiento en Calamuchita." },
      { property: "og:title", content: "Salidas de trekking serrano — Champaquí Adventure" },
      { property: "og:description", content: "Trekking en las sierras de Córdoba con recogida en tu alojamiento." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogoQuery),
  component: Catalogo,
  errorComponent: ({ error }) => <div className="p-8">No pudimos cargar las salidas: {(error as Error).message}</div>,
});

const nivelTono: Record<string, string> = { Bajo: "bg-accent text-accent-foreground", Medio: "bg-secondary text-secondary-foreground", Alto: "bg-destructive text-destructive-foreground" };

function Catalogo() {
  const { data } = useSuspenseQuery(catalogoQuery);
  return (
    <main>
      <section className="topo border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-secondary">Valle de Calamuchita · Córdoba</p>
          <h1 className="mt-3 max-w-3xl text-4xl leading-tight md:text-6xl">Subí a las sierras. Nosotros te buscamos.</h1>
          <p className="mt-4 max-w-xl text-lg text-muted-foreground">Salidas guiadas con recogida en tu alojamiento de Villa General Belgrano, Santa Rosa o Los Reartes.</p>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-10">
        {data.length === 0 ? (
          <Vacio titulo="Todavía no hay salidas" texto="Muy pronto publicamos el calendario de la temporada." />
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {data.map((s, i) => {
              const prox = s.fechas.find((f) => f.estado === "Abierta" || f.estado === "En riesgo");
              return (
                <article key={s.id} className={i % 3 === 0 ? "rounded-md bg-primary p-6 text-primary-foreground" : "hoja rounded-md p-6"}>
                  <div className="flex items-center gap-2">
                    <span className={`rounded-sm px-2 py-0.5 text-xs font-bold uppercase ${nivelTono[s.nivel]}`}>Nivel {s.nivel}</span>
                    <span className="text-sm opacity-80">{s.duracion_dias > 1 ? `${s.duracion_dias} días` : `${s.duracion_horas} h`}</span>
                    {s.exige_4x4 && <span className="text-sm opacity-80">· camino de ripio</span>}
                  </div>
                  <h2 className="mt-3 text-2xl">{s.nombre}</h2>
                  <p className="mt-2 opacity-85">{s.descripcion}</p>
                  <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <p className="font-display text-2xl">{ars(Number(s.precio))}</p>
                      <p className="text-sm opacity-80">
                        {prox ? <>Próxima: {fechaLarga(prox.fecha)} · quedan {prox.lugares_restantes} de {s.cupo}</> : "Sin fechas abiertas"}
                      </p>
                    </div>
                    <Link to="/salidas/$id" params={{ id: s.id }} className="rounded-sm bg-secondary px-5 py-2.5 font-bold text-secondary-foreground hover:opacity-90">
                      Reservar
                    </Link>
                  </div>
                  {prox?.estado === "En riesgo" && <EstadoBadge estado="En riesgo" className="mt-3" />}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
