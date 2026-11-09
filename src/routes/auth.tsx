import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { inicioPorRol, yoQuery } from "@/lib/session";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Ingresar — Champaquí Adventure" },
      { name: "description", content: "Ingresá como caminante, chofer, guía o coordinación." },
      { property: "og:title", content: "Ingresar — Champaquí Adventure" },
      { property: "og:description", content: "Acceso para caminantes y equipo de Champaquí Adventure." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Auth,
});

const PRUEBA = [
  { rol: "Coordinación", email: "coordinacion@champaqui.test" },
  { rol: "Chofer (Ramón Aguirre)", email: "chofer@champaqui.test" },
  { rol: "Chofer (Silvia Paredes)", email: "chofer2@champaqui.test" },
  { rol: "Guía (Lautaro Ferreyra)", email: "guia@champaqui.test" },
  { rol: "Caminante", email: "caminante@champaqui.test" },
];
const CLAVE_PRUEBA = "Champaqui2026!";

function Auth() {
  const [modo, setModo] = useState<"ingresar" | "registro">("ingresar");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [nombre, setNombre] = useState("");
  const [cargando, setCargando] = useState(false);
  const [aviso, setAviso] = useState("");
  const navigate = useNavigate();
  const qc = useQueryClient();

  const entrar = async (e: string, p: string) => {
    setCargando(true);
    const { error } = await supabase.auth.signInWithPassword({ email: e, password: p });
    if (error) { toast.error("Email o contraseña incorrectos"); setCargando(false); return; }
    const yo = await qc.fetchQuery({ ...yoQuery, staleTime: 0 });
    setCargando(false);
    navigate({ to: yo ? inicioPorRol(yo.rol) : "/" });
  };

  const registrar = async () => {
    setCargando(true);
    const { data, error } = await supabase.auth.signUp({ email, password: pass, options: { emailRedirectTo: window.location.origin, data: { nombre } } });
    setCargando(false);
    if (error) { toast.error(error.message); return; }
    if (!data.session) setAviso("Te enviamos un correo para confirmar la cuenta. Después podés ingresar.");
  };

  return (
    <main className="topo min-h-[calc(100vh-56px)] px-4 py-12">
      <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
        <form className="hoja space-y-4 rounded-md p-6" onSubmit={(e) => { e.preventDefault(); modo === "ingresar" ? entrar(email, pass) : registrar(); }}>
          <h1 className="text-2xl">{modo === "ingresar" ? "Ingresar" : "Crear cuenta de caminante"}</h1>
          {modo === "registro" && <div><Label>Nombre</Label><Input required value={nombre} onChange={(e) => setNombre(e.target.value)} /></div>}
          <div><Label>Email</Label><Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div><Label>Contraseña</Label><Input type="password" required minLength={6} value={pass} onChange={(e) => setPass(e.target.value)} /></div>
          {aviso && <p className="rounded-sm bg-accent p-3 text-sm text-accent-foreground">{aviso}</p>}
          <Button type="submit" className="w-full" disabled={cargando}>{modo === "ingresar" ? "Ingresar" : "Crear cuenta"}</Button>
          <button type="button" className="text-sm font-semibold text-primary" onClick={() => setModo(modo === "ingresar" ? "registro" : "ingresar")}>
            {modo === "ingresar" ? "¿No tenés cuenta? Registrate como caminante" : "Ya tengo cuenta"}
          </button>
        </form>
        <section className="rounded-md bg-primary p-6 text-primary-foreground">
          <h2 className="text-xl">Cuentas de prueba</h2>
          <p className="mt-1 text-sm opacity-80">Contraseña: <code className="font-bold">{CLAVE_PRUEBA}</code></p>
          <div className="mt-4 flex flex-col gap-2">
            {PRUEBA.map((c) => (
              <button key={c.email} disabled={cargando} onClick={() => entrar(c.email, CLAVE_PRUEBA)} className="rounded-sm bg-paper px-4 py-2.5 text-left text-ink hover:bg-secondary">
                <span className="font-bold">{c.rol}</span><span className="block text-xs opacity-70">{c.email}</span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
