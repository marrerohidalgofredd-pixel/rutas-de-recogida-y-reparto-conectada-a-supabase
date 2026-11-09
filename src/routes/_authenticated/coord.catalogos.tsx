import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { SoloRol } from "@/components/solo-rol";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { estadoKm, KM_AVISO } from "@/lib/planner";

export const Route = createFileRoute("/_authenticated/coord/catalogos")({
  head: () => ({ meta: [{ title: "Catálogos — Champaquí Adventure" }, { name: "description", content: "Vehículos, personal, paquetes, distancias y fechas." }, { property: "og:title", content: "Catálogos" }, { property: "og:description", content: "Vehículos, personal, paquetes y distancias." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => <SoloRol roles={["coordinacion"]}><Catalogos /></SoloRol>,
});

const sel = "rounded-sm border border-input bg-background px-2 py-1.5 text-sm";

function useCat() {
  return useQuery({
    queryKey: ["catalogos"],
    queryFn: async () => {
      const [v, p, q, d, z, s, f] = await Promise.all([
        supabase.from("vehiculos").select("*").order("nombre"),
        supabase.from("personal").select("*").order("tipo").order("nombre"),
        supabase.from("paquetes").select("*, fechas(fecha, salidas(nombre))"),
        supabase.from("distancias").select("*").order("zona_a"),
        supabase.from("zonas").select("*").order("nombre"),
        supabase.from("salidas").select("id, nombre, cupo, umbral_pocos_cupos").order("nombre"),
        supabase.from("fechas").select("id, fecha, salidas(nombre)").order("fecha"),
      ]);
      return { vehiculos: v.data ?? [], personal: p.data ?? [], paquetes: q.data ?? [], distancias: d.data ?? [], zonas: z.data ?? [], salidas: s.data ?? [], fechas: f.data ?? [] };
    },
  });
}

async function guardar(p: PromiseLike<{ error: { message: string } | null }>, ok: string) {
  const { error } = await p;
  if (error) { toast.error(error.message); return false; }
  toast.success(ok); return true;
}

function Catalogos() {
  const { data, isLoading } = useCat();
  const qc = useQueryClient();
  const recargar = () => qc.invalidateQueries({ queryKey: ["catalogos"] });
  const [nv, setNv] = useState({ nombre: "", asientos: 4, carga_max: 200, es_4x4: true, costo_km: 500 });
  const [np, setNp] = useState({ nombre: "", tipo: "guia", nivel: "Medio", conduce: false });
  const [nq, setNq] = useState({ tipo: "", kg_unitario: 1, cantidad: 1, punto_entrega: "Villa Alpina", costo: 0, fecha_id: "" });
  const [nd, setNd] = useState({ zona_a: "", zona_b: "", minutos: 10, km: 8 });
  const [nf, setNf] = useState({ salida_id: "", fecha: "" });
  if (isLoading || !data) return <p className="p-8">Cargando…</p>;
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl">Catálogos</h1>
      <Tabs defaultValue="vehiculos" className="mt-6">
        <TabsList><TabsTrigger value="vehiculos">Vehículos</TabsTrigger><TabsTrigger value="personal">Personal</TabsTrigger><TabsTrigger value="paquetes">Paquetes</TabsTrigger><TabsTrigger value="distancias">Distancias</TabsTrigger><TabsTrigger value="fechas">Fechas</TabsTrigger><TabsTrigger value="salidas">Salidas</TabsTrigger></TabsList>

        <TabsContent value="vehiculos" className="space-y-3">
          {data.vehiculos.map((v) => {
            const e = estadoKm({ km_ultimo_service: Number(v.km_ultimo_service) });
            return (
              <div key={v.id} className="hoja flex flex-wrap items-center gap-3 rounded-md p-3">
                <b className="w-48">{v.nombre}</b>
                <span className="text-sm">{v.asientos} asientos · {v.carga_max} kg · {v.es_4x4 ? "4x4" : "sin 4x4"} · ${v.costo_km}/km</span>
                <span className={`text-sm font-bold ${e === "bloqueado" ? "text-destructive" : e === "aviso" ? "text-secondary" : ""}`}>{Math.round(Number(v.km_ultimo_service))} km desde service {e === "aviso" && `(aviso ≥ ${KM_AVISO})`}{e === "bloqueado" && "(bloqueado)"}</span>
                <label className="text-sm">Service: <input type="date" className={sel} defaultValue={v.service_fecha ?? ""} onBlur={async (ev) => { if (await guardar(supabase.from("vehiculos").update({ service_fecha: ev.target.value || null }).eq("id", v.id), "Fecha de service guardada")) recargar(); }} /></label>
                <Button size="sm" variant="outline" onClick={async () => { if (await guardar(supabase.from("vehiculos").update({ km_ultimo_service: 0, service_fecha: null }).eq("id", v.id), "Service registrado: km en cero")) recargar(); }}>Service hecho</Button>
              </div>
            );
          })}
          <form className="flex flex-wrap items-end gap-2 rounded-md bg-muted p-3" onSubmit={async (e) => { e.preventDefault(); if (await guardar(supabase.from("vehiculos").insert(nv), "Vehículo agregado")) recargar(); }}>
            <Input required placeholder="Nombre" className="w-48" value={nv.nombre} onChange={(e) => setNv({ ...nv, nombre: e.target.value })} />
            <Input type="number" className="w-24" title="Asientos" value={nv.asientos} onChange={(e) => setNv({ ...nv, asientos: +e.target.value })} />
            <Input type="number" className="w-24" title="Carga kg" value={nv.carga_max} onChange={(e) => setNv({ ...nv, carga_max: +e.target.value })} />
            <Input type="number" className="w-24" title="$ por km" value={nv.costo_km} onChange={(e) => setNv({ ...nv, costo_km: +e.target.value })} />
            <label className="text-sm"><input type="checkbox" checked={nv.es_4x4} onChange={(e) => setNv({ ...nv, es_4x4: e.target.checked })} /> 4x4</label>
            <Button type="submit" size="sm">Agregar vehículo</Button>
          </form>
        </TabsContent>

        <TabsContent value="personal" className="space-y-3">
          {data.personal.map((p) => (
            <div key={p.id} className="hoja flex flex-wrap items-center gap-3 rounded-md p-3">
              <b className="w-48">{p.nombre}</b><span className="text-sm">{p.tipo} · nivel {p.nivel} · {p.conduce ? "conduce" : "no conduce"} {p.user_id && "· tiene cuenta"}</span>
            </div>
          ))}
          <form className="flex flex-wrap items-end gap-2 rounded-md bg-muted p-3" onSubmit={async (e) => { e.preventDefault(); if (await guardar(supabase.from("personal").insert(np), "Persona agregada")) recargar(); }}>
            <Input required placeholder="Nombre" className="w-48" value={np.nombre} onChange={(e) => setNp({ ...np, nombre: e.target.value })} />
            <select className={sel} value={np.tipo} onChange={(e) => setNp({ ...np, tipo: e.target.value })}><option value="guia">guía</option><option value="chofer">chofer</option></select>
            <select className={sel} value={np.nivel} onChange={(e) => setNp({ ...np, nivel: e.target.value })}>{["Bajo", "Medio", "Alto"].map((n) => <option key={n}>{n}</option>)}</select>
            <label className="text-sm"><input type="checkbox" checked={np.conduce} onChange={(e) => setNp({ ...np, conduce: e.target.checked })} /> conduce</label>
            <Button type="submit" size="sm">Agregar</Button>
          </form>
        </TabsContent>

        <TabsContent value="paquetes" className="space-y-3">
          {data.paquetes.map((p) => (
            <div key={p.id} className="hoja flex flex-wrap items-center gap-3 rounded-md p-3">
              <b className="w-48">{p.cantidad} × {p.tipo}</b><span className="text-sm">{Number(p.kg_unitario) * p.cantidad} kg → {p.punto_entrega} · {p.fechas ? `${p.fechas.salidas?.nombre} ${p.fechas.fecha}` : "sin fecha"}</span>
              <label className="flex items-center gap-1 text-sm">Precio $
                <Input type="number" min={0} className="w-28" aria-label={`Precio de ${p.tipo}`} defaultValue={Number(p.costo)}
                  onBlur={async (e) => { const v = +e.target.value; if (v !== Number(p.costo) && await guardar(supabase.from("paquetes").update({ costo: v }).eq("id", p.id), "Precio actualizado")) recargar(); }} />
              </label>
              <Button size="sm" variant="outline" onClick={async () => { if (await guardar(supabase.from("paquetes").delete().eq("id", p.id), "Paquete quitado")) recargar(); }}>Quitar</Button>
            </div>
          ))}
          <form className="flex flex-wrap items-end gap-2 rounded-md bg-muted p-3" onSubmit={async (e) => { e.preventDefault(); if (await guardar(supabase.from("paquetes").insert({ ...nq, fecha_id: nq.fecha_id || null }), "Paquete agregado")) recargar(); }}>
            <Input required placeholder="Tipo" className="w-40" value={nq.tipo} onChange={(e) => setNq({ ...nq, tipo: e.target.value })} />
            <Input type="number" step="0.1" className="w-20" title="kg c/u" value={nq.kg_unitario} onChange={(e) => setNq({ ...nq, kg_unitario: +e.target.value })} />
            <Input type="number" className="w-20" title="Cantidad" value={nq.cantidad} onChange={(e) => setNq({ ...nq, cantidad: +e.target.value })} />
            <select className={sel} value={nq.punto_entrega} onChange={(e) => setNq({ ...nq, punto_entrega: e.target.value })}>{data.zonas.map((z) => <option key={z.nombre}>{z.nombre}</option>)}</select>
            <Input type="number" className="w-28" title="Costo" value={nq.costo} onChange={(e) => setNq({ ...nq, costo: +e.target.value })} />
            <select className={sel} value={nq.fecha_id} onChange={(e) => setNq({ ...nq, fecha_id: e.target.value })}><option value="">Fecha…</option>{data.fechas.map((f) => <option key={f.id} value={f.id}>{f.fecha} {f.salidas?.nombre}</option>)}</select>
            <Button type="submit" size="sm">Agregar paquete</Button>
          </form>
        </TabsContent>

        <TabsContent value="distancias">
          <table className="w-full text-sm"><thead><tr className="text-left"><th>Desde</th><th>Hasta</th><th>Min</th><th>Km</th></tr></thead>
            <tbody>{data.distancias.filter((d) => d.zona_a < d.zona_b).map((d) => <tr key={d.zona_a + d.zona_b} className="border-t border-border"><td className="py-1">{d.zona_a}</td><td>{d.zona_b}</td><td>{d.minutos}</td><td>{d.km}</td></tr>)}</tbody></table>
          <form className="mt-3 flex flex-wrap items-end gap-2 rounded-md bg-muted p-3" onSubmit={async (e) => { e.preventDefault(); const r = { ...nd }; if (await guardar(supabase.from("distancias").upsert([r, { ...r, zona_a: r.zona_b, zona_b: r.zona_a }]), "Distancia guardada (ida y vuelta)")) recargar(); }}>
            {(["zona_a", "zona_b"] as const).map((k) => <select key={k} required className={sel} value={nd[k]} onChange={(e) => setNd({ ...nd, [k]: e.target.value })}><option value="">Zona…</option>{data.zonas.map((z) => <option key={z.nombre}>{z.nombre}</option>)}</select>)}
            <Input type="number" className="w-20" value={nd.minutos} onChange={(e) => setNd({ ...nd, minutos: +e.target.value })} />
            <Input type="number" className="w-20" value={nd.km} onChange={(e) => setNd({ ...nd, km: +e.target.value })} />
            <Button type="submit" size="sm">Guardar</Button>
          </form>
        </TabsContent>

        <TabsContent value="salidas" className="space-y-3">
          <p className="text-sm text-muted-foreground">Una fecha abierta pasa a «Pocos cupos» cuando le quedan esta cantidad de lugares o menos. Con 0 no se activa por lugares (sigue el aviso por no llegar al mínimo).</p>
          {data.salidas.map((s) => (
            <div key={s.id} className="hoja flex flex-wrap items-center gap-3 rounded-md p-3">
              <b className="flex-1">{s.nombre}</b><span className="text-sm">cupo {s.cupo}</span>
              <label className="flex items-center gap-1 text-sm">Pocos cupos con ≤
                <Input type="number" min={0} max={s.cupo} className="w-20" aria-label={`Umbral de pocos cupos de ${s.nombre}`} defaultValue={s.umbral_pocos_cupos}
                  onBlur={async (e) => { const v = Math.max(0, Math.round(+e.target.value)); if (v !== s.umbral_pocos_cupos && await guardar(supabase.from("salidas").update({ umbral_pocos_cupos: v }).eq("id", s.id), "Umbral guardado")) { await supabase.rpc("refrescar_estados"); recargar(); qc.invalidateQueries({ queryKey: ["calendario"] }); } }} />
                lugares
              </label>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="fechas" className="space-y-2">
          {data.fechas.map((f) => <p key={f.id} className="text-sm">{f.fecha} · {f.salidas?.nombre}</p>)}
          <form className="flex flex-wrap items-end gap-2 rounded-md bg-muted p-3" onSubmit={async (e) => { e.preventDefault(); const s = data.salidas.find((x) => x.id === nf.salida_id); if (!s) return; if (await guardar(supabase.from("fechas").insert({ salida_id: s.id, fecha: nf.fecha, lugares_restantes: s.cupo }), "Fecha publicada")) recargar(); }}>
            <select required className={sel} value={nf.salida_id} onChange={(e) => setNf({ ...nf, salida_id: e.target.value })}><option value="">Salida…</option>{data.salidas.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}</select>
            <Input required type="date" className="w-44" value={nf.fecha} onChange={(e) => setNf({ ...nf, fecha: e.target.value })} />
            <Button type="submit" size="sm">Agregar fecha</Button>
          </form>
        </TabsContent>
      </Tabs>
    </main>
  );
}
