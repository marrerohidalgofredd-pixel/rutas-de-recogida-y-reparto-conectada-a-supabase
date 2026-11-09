# Migrar Champaquí Adventure a este proyecto (Supabase propio)

Sigo `MIGRAR_A_SUPABASE_PROPIO.md` al pie de la letra, contra el Supabase ya conectado (xlfeooasymvyvgxiipcq).

## 1. Base de datos (en orden, una migración por archivo, sin modificar el SQL)
1. `0000_esquema_champaqui.sql`
2. `0001_fix_publicar_rutas.sql`
3. `0002_guia_ve_toda_la_salida.sql`
4. `0003_fix_hojas_lectura_recursion.sql`
5. `0004_umbral_pocos_cupos.sql`
6. `supabase/seed.sql` (datos del briefing + 5 cuentas de prueba)
7. `supabase/datos_actuales.sql` (datos actuales)

Si algún paso falla, freno y te muestro el error sin tocar los archivos.

## 2. Autenticación
- Email habilitado y "Confirm email" desactivado. Si no lo puedo cambiar desde acá, te dejo el enlace al panel de Supabase para hacerlo con un clic.

## 3. Código
- Copiar `src/` (sin `src/integrations/supabase/client.ts` ni `types.ts`, que ya genera este proyecto), `README.md`, `AGENTS.md`, `roadmap.md`.
- Excepción necesaria: este proyecto NO trae los archivos de conexión del lado servidor (`auth-middleware.ts`, `client.server.ts`, `auth-attacher.ts`, `cron-auth.ts`, `previewAuthStorage.ts`) que usa la app, así que los copio desde el ZIP (no contienen claves) y reviso que `src/start.ts` registre el middleware de autenticación.
- Instalar `@dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities` y cualquier otra dependencia del `package.json` original que falte.
- `tsconfig.json`: `"noUncheckedIndexedAccess": false`.
- Los tipos de la base se regeneran solos después de las migraciones.

## 4. Variables
- Las `VITE_SUPABASE_*` ya están cargadas. Verifico que `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY` estén disponibles en el servidor; la service_role nunca va al navegador ni al repositorio.

## 5. Verificar
- Entrar como coordinacion@champaqui.test → fecha del domingo 15/11 → Proponer rutas: Combi rechazada, 2 camionetas, salida 5:55.
- Correr `bunx vitest run src/lib/planner.test.ts` (16 tests).
