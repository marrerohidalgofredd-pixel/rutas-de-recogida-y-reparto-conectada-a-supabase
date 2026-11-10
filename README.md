# Champaquí Adventure — Planificador de rutas de recogida y reparto

App para salidas de trekking en Calamuchita (Córdoba). Agrupa paradas por zona, respeta asientos y carga de cada vehículo y arma hojas de ruta con horarios reales y el margen de cada salida.

## Cómo entrar (claves de uso)

Abrí la app, tocá **Ingresar** (`/auth`) y usá cualquiera de estas cuentas. Todas tienen la misma contraseña:

**Contraseña: `Champaqui2026!`**

| Rol | Correo | Persona | Qué ve |
|---|---|---|---|
| Coordinación | `coordinacion@champaqui.test` | Coordinación | Calendario, planificar rutas, reservas y señas, catálogos, métricas |
| Chofer | `chofer@champaqui.test` | Ramón Aguirre | Sus hojas de ruta, marcar recogida / ausente |
| Chofer | `chofer2@champaqui.test` | Silvia Paredes | Sus hojas de ruta |
| Guía | `guia@champaqui.test` | Lautaro Ferreyra | Pasajeros de su salida, registrar cierre |
| Caminante | `caminante@champaqui.test` | Caminante de prueba | Sus reservas (A y E ya cargadas) |

- No hay confirmación ni recuperación por correo. Cualquiera puede registrarse desde `/auth`; las cuentas nuevas son siempre de caminante.
- Para dar rol de chofer, guía o coordinación a una cuenta nueva, se cambia en la tabla `user_roles` desde el panel de Supabase (y, si es personal, se vincula en `personal.user_id`).

## Dejarlo andando (checklist)

1. **Base de datos** (ya corrida en este proyecto, en este orden):
   1. `drizzle/migrations/0000_esquema_champaqui.sql`
   2. `0001_fix_publicar_rutas.sql`
   3. `0002_guia_ve_toda_la_salida.sql`
   4. `0003_fix_hojas_lectura_recursion.sql`
   5. `0004_umbral_pocos_cupos.sql`
   6. `supabase/seed.sql` (datos del briefing + cuentas de prueba)
   7. `supabase/datos_actuales.sql` (datos actuales)
2. **Autenticación**: en Supabase → Authentication → Providers → Email: Email habilitado y **"Confirm email" desactivado**.
3. **Variables del servidor**: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` (y `SUPABASE_SERVICE_ROLE_KEY` solo en el servidor). Las del navegador (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`) ya están en el proyecto. La clave de servicio nunca va al navegador ni al repositorio.
4. **Verificar**: entrar como `coordinacion@champaqui.test` → fecha del domingo 15/11 → **Proponer rutas**: Combi rechazada por ripio, 2 camionetas, primera salida 05:55.
5. **Pruebas**: `bunx vitest run src/lib/planner.test.ts` (24 pruebas).
6. **Compartir**: invitar a `partners@kodarvia.com` desde el botón Compartir del proyecto en Lovable.

Guía paso a paso para revisar las reglas en la previsualización: `VERIFICAR.md`.

## Stack
React 19 + TanStack Start + Tailwind CSS v4 + Supabase propio (Postgres, Auth, RLS).

## Pantallas
- Públicas: catálogo (`/`), detalle y reserva (`/salidas/:id`), ingreso (`/auth`).
- Caminante: `/mis-reservas` (Pendiente / Confirmada / Vencida / Cancelada / Reubicar, WhatsApp y .ics).
- Chofer: `/chofer` y `/chofer/:hojaId` (alto contraste, Marcar recogida / Ausente).
- Guía: `/guia` (pasajeros, quién subió y quién faltó, Registrar cierre).
- Coordinación: `/coord` (calendario), `/coord/fecha/:id` (Proponer rutas, barras de asientos y peso, arrastrar paradas, Publicar), `/coord/reservas` (señas), `/coord/catalogos`, `/coord/metricas`.

## Caso de demostración
Domingo 15/11/2026, "Puesto Moisés López y Cascada Las Petacas": 2 caminantes en Santa Rosa, 2 en Villa General Belgrano, 3 en Los Reartes, viandas y agua para Puesto Moisés López. Coordinación → Calendario → Planificar → Proponer rutas: la Combi se rechaza por el ripio, se usan las dos camionetas y la primera salida de la base es 05:55 (Sierra: Santa Rosa 6:10 → Villa General Belgrano → Villa Alpina 7:40, 126 km, $151.200).

## Reglas
Implementadas en `src/lib/planner.ts` (probadas en `src/lib/planner.test.ts`) y en funciones SQL:

- Solo reservas Confirmadas. Zonas que exigen 4x4 primero, vehículos 4x4 primero, sin partir reservas, orden por zona más cercana desde la base. Ripio solo 4x4.
- Asientos = caminantes + guías (el chofer no cuenta). Peso = 10 kg por persona + paquetes.
- Llegada 20 min antes, 5 min por parada, 10 por entrega, desde la primera recogida hasta el inicio ≤ 90 min, salida calculada hacia atrás.
- 1 guía cada 8; nivel Alto exige guía Alto; guía conduce solo con grupo ≤ 6; chofer ≤ 8 h de volante y ≥ 10 h de descanso; salidas de 2 días bloquean al guía ambos días.
- Service en la fecha oculta el vehículo; aviso a 9.000 km, bloqueo a 10.000 (los km se suman al cerrar).
- Seña 30% → Confirmada; Pendiente retiene 24 h; Vencida devuelve lugares; cancelación < 48 h pierde la seña; suspender pasa reservas a Reubicar; sin mínimo a 3 días o con pocos cupos (umbral por salida) → En riesgo.
- Margen = ingresos − km × costo − $40.000 por guía y día − paquetes − 12%.

## Base de datos
- Cada operación de cupo/saldo (`crear_reserva`, `registrar_sena`, `cancelar_reserva`, `suspender_fecha`, `publicar_rutas`, `registrar_cierre`) corre en una sola transacción, con clave de idempotencia; si hay conflicto se muestra el mensaje en pantalla.
- Un rol por usuario en `user_roles`, no editable desde la app. El chofer solo ve sus hojas.

## Criterios de aceptación (verificados el 09/11/2026)

| Criterio | Cómo se comprobó | Resultado |
|---|---|---|
| Villa Alpina solo admite 4x4 y se explica el rechazo | Prueba + pantalla de coordinación ("Combi: No entra por el ripio, elegí una 4x4") | OK |
| Caminantes + guías ≤ asientos | Prueba "Excede asientos" | OK |
| Mochilas (10 kg) + paquetes ≤ carga máxima | Prueba "Excede la carga" | OK |
| Reordenar paradas recalcula horarios y km sin recargar | Prueba del recálculo (la pantalla lo usa en vivo al arrastrar) | OK |
| Llegada 20 min antes; recogida ≤ 90 min | Pruebas (7:40 para inicio 8:00; aviso al pasar 90) | OK |
| 1 guía cada 8, redondeando hacia arriba | Prueba (8→1, 9→2, 17→3) | OK |
| Guía maneja solo con grupo ≤ 6 y habilitación | Prueba | OK |
| Chofer ≤ 8 h de volante y ≥ 10 h de descanso | Prueba | OK |
| Vehículo en service no aparece | Prueba | OK |
| Aviso a 9.000 km, bloqueo a 10.000 | Prueba + validación al publicar | OK |
| Suspender libera vehículos/personal y pasa reservas a Reubicar | Prueba en la base (hojas borradas, reservas Reubicar) | OK |
| Sin mínimo a 3 días → En riesgo | Prueba en la base (12/11 pasa a En riesgo; 14/11 sigue Abierta) | OK |
| Margen descuenta km, viáticos, paquetes y honorario | Prueba | OK |
| RLS: el chofer solo ve sus hojas | Prueba en la base (Ramón ve 1, Silvia 0, caminante 0) | OK |
| Caso del briefing reproducible con datos sintéticos | Pantalla: 2 camionetas, Combi rechazada, salida 05:55 | OK |
| README, SQL y `.env.example` en el proyecto | `README.md`, `drizzle/migrations/*.sql`, `supabase/seed.sql`, `supabase/datos_actuales.sql`, `.env.example` | OK |
| Vista previa funcionando contra Supabase | https://id-preview--c5be6161-75af-5391-9620-a500b4860bce.lovable.app | OK |
| Proyecto compartido con partners@kodarvia.com | Lo hace el dueño: botón **Share/Compartir** arriba a la derecha → invitar ese correo | Pendiente (usuario) |

Pruebas automáticas: `bunx vitest run src/lib/planner.test.ts` → 24 pruebas OK.

## Pendientes recomendados
- Activar en Supabase la protección contra contraseñas filtradas (Authentication → Policies).
- Antes de abrir al público, cambiar la contraseña de las cuentas de prueba o borrarlas.
