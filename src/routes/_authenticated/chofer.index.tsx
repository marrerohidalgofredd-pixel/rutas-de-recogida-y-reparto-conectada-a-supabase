import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { SoloRol } from "@/components/solo-rol";
import { EstadoBadge } from "@/components/estado-badge";
import { cargarHojas } from "@/lib/hojas";
import { fechaLarga } from "@/lib/acciones";

export const Route = createFileRoute("/_authenticated/chofer/")({
  head: () => ({ meta: [{ title: "Mis hojas de ruta — Champaquí Adventure" }, { name: "description", content: "Hojas de ruta asignadas al chofer." }, { property: "og:title", content: "Mis hojas de ruta" }, { property: "og:description", content: "Hojas de ruta asignadas." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => <SoloRol roles={["chofer", "coordinacion"]}><Lista /></SoloRol>,
});

function Lista() {
  const { data, isLoading } = useQuery({ queryKey: ["hojas-chofer"], queryFn: () => cargarHojas({}) });
  return (
    <main className="alto-contraste min-h-screen px-4 py-8">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-3xl">Mis hojas de ruta</h1>
        <div className="mt-6 space-y-4">
          {isLoading ? <p className="text-xl">Cargando…</p> : !data?.hojas.length ? (
            <div className="rounded-md border-2 border-paper p-8 text-center text-xl">No tenés hojas de ruta asignadas.</div>
          ) : data.hojas.map((h) => (
            <Link key={h.id} to="/chofer/$hojaId" params={{ hojaId: h.id }} className="block rounded-md border-2 border-paper p-5 hover:bg-sidebar-accent">
              <p className="text-lg capitalize opacity-80">{fechaLarga(h.fechas!.fecha)}</p>
              <p className="font-display text-2xl">{h.fechas!.salidas!.nombre}</p>
              <p className="mt-2 text-2xl">Salís de la base <b className="text-secondary">{h.hora_salida_base.slice(0, 5)}</b> · {h.vehiculos!.nombre}</p>
              <div className="mt-2"><EstadoBadge estado={h.cerrada ? "Realizada" : h.fechas!.estado} /></div>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
