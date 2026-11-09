# Champaquí Adventure — Planificador de rutas de recogida y reparto

App para salidas de trekking en Calamuchita (Córdoba). Agrupa paradas por zona, respeta asientos y carga de cada vehículo y arma hojas de ruta con horarios reales y el margen de cada salida.

## Stack
React 19 + TanStack Start + Tailwind CSS v4 + Lovable Cloud (Postgres, Auth, RLS).

## Pantallas
- Públicas: catálogo (`/`), detalle y reserva (`/salidas/:id`), ingreso (`/auth`).
- Caminante: `/mis-reservas` (Pendiente / Confirmada / Vencida / Cancelada / Reubicar, WhatsApp y .ics).
- Chofer: `/chofer` y `/chofer/:hojaId` (alto contraste, Marcar recogida / Ausente).
- Guía: `/guia` (pasajeros, quién subió y quién faltó, Registrar cierre).
- Coordinación: `/coord` (calendario), `/coord/fecha/:id` (Proponer rutas, barras de asientos y peso, arrastrar paradas, Publicar), `/coord/reservas` (señas), `/coord/catalogos`, `/coord/metricas`.

## Cuentas de prueba
Contraseña: `Champaqui2026!` — coordinacion@, chofer@ (Ramón Aguirre), chofer2@ (Silvia Paredes), guia@ (Lautaro Ferreyra), caminante@ `champaqui.test`. Sin confirmación ni recuperación por correo; el registro público crea siempre cuentas de caminante.

## Datos de prueba
Salidas, tabla de distancias, vehículos, personal y paquetes tomados del briefing (`supabase/seed.sql`).

## Caso de demostración
Domingo 15/11/2026, "Puesto Moisés López y Cascada Las Petacas": 2 caminantes en Santa Rosa, 2 en Villa General Belgrano, 3 en Los Reartes, viandas y agua para Puesto Moisés López. Coordinación → Calendario → Planificar → Proponer rutas: la Combi se rechaza por el ripio, se usan las dos camionetas y la primera salida de la base es 05:55 (Sierra: Santa Rosa 6:10 → Villa General Belgrano → Villa Alpina 7:40, 126 km, $151.200, como el ejemplo del briefing).

## Reglas
Implementadas en `src/lib/planner.ts` (probadas en `src/lib/planner.test.ts`, `bunx vitest run`) y en funciones SQL:
- Solo reservas Confirmadas. Zonas que exigen 4x4 primero, vehículos 4x4 primero, sin partir reservas, orden por zona más cercana desde la base. Ripio solo 4x4.
- Asientos = caminantes + guías (el chofer no cuenta). Peso = 10 kg por persona + paquetes.
- Llegada 20 min antes, 5 min por parada, 10 por entrega, desde la primera recogida hasta el inicio ≤ 90 min, salida calculada hacia atrás.
- 1 guía cada 8; nivel Alto exige guía Alto; guía conduce solo con grupo ≤ 6; chofer ≤ 8 h de volante y ≥ 10 h de descanso; salidas de 2 días bloquean al guía ambos días.
- Service en la fecha oculta el vehículo; aviso a 9.000 km, bloqueo a 10.000 (los km se suman al cerrar).
- Seña 30% → Confirmada; Pendiente retiene 24 h; Vencida devuelve lugares; cancelación < 48 h pierde la seña; suspender pasa reservas a Reubicar; sin mínimo a 3 días → En riesgo.
- Margen = ingresos − km × costo − $40.000 por guía y día − paquetes − 12%.

## Base de datos
- Esquema, RLS y operaciones atómicas: `drizzle/migrations/0000_esquema_champaqui.sql`.
- Datos sintéticos: `supabase/seed.sql`.
- Cada operación de cupo/saldo (`crear_reserva`, `registrar_sena`, `cancelar_reserva`, `suspender_fecha`, `publicar_rutas`, `registrar_cierre`) corre en una sola transacción, con clave de idempotencia; si hay conflicto se muestra el mensaje en pantalla.
- Un rol por usuario en `user_roles`, no editable desde la app. El chofer solo ve sus hojas.

## Variables
Ver `.env.example`. La clave de servicio no se usa ni se guarda en el repositorio.
