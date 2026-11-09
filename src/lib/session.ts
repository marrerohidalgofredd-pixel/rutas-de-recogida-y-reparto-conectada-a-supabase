import { queryOptions, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type Rol = "caminante" | "chofer" | "guia" | "coordinacion";
export type Yo = { id: string; email: string; nombre: string; rol: Rol; personal_id: string | null } | null;

export const yoQuery = queryOptions({
  queryKey: ["yo"],
  queryFn: async (): Promise<Yo> => {
    if (typeof window === "undefined") return null;
    const { data } = await supabase.auth.getUser();
    const u = data.user;
    if (!u) return null;
    const [{ data: r }, { data: p }, { data: per }] = await Promise.all([
      supabase.from("user_roles").select("role").eq("user_id", u.id).maybeSingle(),
      supabase.from("profiles").select("nombre").eq("id", u.id).maybeSingle(),
      supabase.from("personal").select("id").eq("user_id", u.id).maybeSingle(),
    ]);
    return { id: u.id, email: u.email ?? "", nombre: p?.nombre ?? "", rol: (r?.role ?? "caminante") as Rol, personal_id: per?.id ?? null };
  },
  staleTime: 60_000,
});

export const useYo = () => useQuery(yoQuery);

export const inicioPorRol = (rol: Rol) =>
  rol === "coordinacion" ? "/coord" : rol === "chofer" ? "/chofer" : rol === "guia" ? "/guia" : "/mis-reservas";
