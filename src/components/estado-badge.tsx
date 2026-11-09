import { cn } from "@/lib/utils";

const tono: Record<string, string> = {
  Confirmada: "bg-primary text-primary-foreground",
  Recogida: "bg-primary text-primary-foreground",
  Completada: "bg-accent text-accent-foreground",
  Realizada: "bg-accent text-accent-foreground",
  Planificada: "bg-primary text-primary-foreground",
  "En curso": "bg-secondary text-secondary-foreground",
  Pendiente: "bg-secondary text-secondary-foreground",
  Abierta: "bg-accent text-accent-foreground",
  Completa: "bg-ink text-paper",
  "En riesgo": "bg-destructive text-destructive-foreground",
  Vencida: "bg-muted text-muted-foreground",
  Cancelada: "bg-muted text-muted-foreground",
  Ausente: "bg-destructive text-destructive-foreground",
  Reubicar: "bg-destructive text-destructive-foreground",
  Suspendida: "bg-destructive text-destructive-foreground",
};

export function EstadoBadge({ estado, className }: { estado: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-sm px-2 py-0.5 text-xs font-semibold uppercase tracking-wide", tono[estado] ?? "bg-muted", className)}>
      {estado === "En riesgo" ? "Pocos cupos" : estado}
    </span>
  );
}

export function Vacio({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <div className="hoja rounded-md p-10 text-center">
      <p className="font-display text-lg">{titulo}</p>
      <p className="mt-2 text-muted-foreground">{texto}</p>
    </div>
  );
}
