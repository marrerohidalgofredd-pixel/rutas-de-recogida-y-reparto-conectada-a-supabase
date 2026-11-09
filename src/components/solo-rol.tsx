import type { ReactNode } from "react";
import { useYo, type Rol } from "@/lib/session";
import { Vacio } from "./estado-badge";

export function SoloRol({ roles, children }: { roles: Rol[]; children: ReactNode }) {
  const { data: yo, isLoading } = useYo();
  if (isLoading) return <p className="p-8 text-muted-foreground">Cargando…</p>;
  if (!yo || !roles.includes(yo.rol)) return <main className="mx-auto max-w-xl p-8"><Vacio titulo="Sin acceso" texto="Esta pantalla es para otro rol." /></main>;
  return <>{children}</>;
}
