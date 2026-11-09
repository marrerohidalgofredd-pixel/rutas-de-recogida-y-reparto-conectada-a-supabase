import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

/** Llama una operación atómica de la base. La clave de idempotencia evita duplicados en reintentos. */
export async function operar(fn: string, args: Record<string, unknown>, clave: string | null = crypto.randomUUID()) {
  const params = clave === null ? args : { ...args, p_clave: clave };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase.rpc as any)(fn, params);
  if (error) {
    toast.error(error.message.replace(/^.*?: /, ""));
    throw error;
  }
  const msg = (data as { mensaje?: string } | null)?.mensaje;
  if (msg) toast.success(msg);
  return data as Record<string, unknown>;
}

export function whatsappUrl(texto: string) {
  return `https://wa.me/?text=${encodeURIComponent(texto)}`;
}

export function descargarIcs(o: { titulo: string; fecha: string; hora: string; horas: number; lugar: string; descripcion: string }) {
  const [y, m, d] = o.fecha.split("-").map(Number);
  const [hh, mm] = o.hora.split(":").map(Number);
  // Córdoba es UTC-3 sin horario de verano
  const ini = new Date(Date.UTC(y, m - 1, d, hh + 3, mm));
  const fin = new Date(ini.getTime() + o.horas * 3600_000);
  const f = (x: Date) => x.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Champaqui Adventure//ES", "BEGIN:VEVENT",
    `UID:${crypto.randomUUID()}@champaqui`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(ini)}`, `DTEND:${f(fin)}`,
    `SUMMARY:${o.titulo}`, `LOCATION:${o.lugar}`, `DESCRIPTION:${o.descripcion.replace(/\n/g, "\\n")}`,
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  const a = document.createElement("a"); a.href = url; a.download = "salida-champaqui.ics"; a.click();
  URL.revokeObjectURL(url);
}

export const fechaLarga = (f: string) =>
  new Date(f + "T12:00:00").toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" });
