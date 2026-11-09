# Migrar Champaquí Adventure a un proyecto nuevo con Supabase propio

## 1. Base de datos (en el SQL Editor de tu Supabase, en este orden)
1. drizzle/migrations/0000_esquema_champaqui.sql
2. drizzle/migrations/0001_fix_publicar_rutas.sql
3. drizzle/migrations/0002_guia_ve_toda_la_salida.sql
4. drizzle/migrations/0003_fix_hojas_lectura_recursion.sql
5. drizzle/migrations/0004_umbral_pocos_cupos.sql
6. supabase/seed.sql  (datos del briefing + 5 cuentas de prueba, contraseña Champaqui2026!)
7. supabase/datos_actuales.sql  (reemplaza los datos por los actuales de la app, con todo lo cambiado a mano: precios, estados, umbrales, reservas, hojas de ruta)

Si algún paso falla, frenar y mostrar el error; no modificar los archivos sin avisar.

## 2. Autenticación (Authentication → Providers → Email)
- Email habilitado, "Confirm email" desactivado (el briefing pide sin confirmación ni recuperación).

## 3. Código
- Copiar la carpeta `src/` (excepto `src/integrations/supabase/*`, que el proyecto nuevo genera solo), `README.md`, `AGENTS.md`, `roadmap.md`.
- Instalar dependencias: @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities.
- En tsconfig.json: "noUncheckedIndexedAccess": false.
- Regenerar los tipos de la base (src/integrations/supabase/types.ts) después de correr las migraciones.

## 4. Variables (.env, ver .env.example)
VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, VITE_SUPABASE_PROJECT_ID, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY.
Nunca poner la service_role en el navegador ni en el repositorio.

## 5. Verificar
- Entrar como coordinacion@champaqui.test → fecha del domingo 15/11 → Proponer rutas: Combi rechazada, 2 camionetas, salida 5:55.
- Correr `bunx vitest run src/lib/planner.test.ts` (16 tests).
