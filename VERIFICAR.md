# Cómo comprobar las reglas clave en la previsualización

URL: https://id-preview--c5be6161-75af-5391-9620-a500b4860bce.lovable.app — contraseña de todas las cuentas: `Champaqui2026!`

## 1. Villa Alpina solo 4x4
1. Ingresar como `coordinacion@champaqui.test` → Calendario → domingo 15/11 (Puesto Moisés López) → **Planificar** → **Proponer rutas**.
2. Resultado: aviso rojo "Combi: No entra por el ripio, elegí una 4x4"; se usan las 2 camionetas; primera salida 05:55.
3. En una hoja, cambiar el vehículo a **Combi** en el selector: aparece el rechazo explicado y no deja publicar.

## 2. Asientos, peso y recálculo
- En la misma pantalla, las barras de asientos (caminantes + guías) y peso (10 kg por persona + paquetes) se ponen rojas si se exceden.
- Arrastrar una parada: horarios y km cambian al instante, sin recargar.

## 3. Descanso y volante del chofer (≤ 8 h volante, ≥ 10 h descanso)
1. Como coordinación, planificar y **Publicar** la fecha 14/11 (Quebrada de Yatán, 7:00 a 20:00) con Ramón Aguirre de chofer.
2. Ir al 15/11 → **Proponer rutas**: Ramón ya no se ofrece (terminó tarde el 14 y tendría menos de 10 h de descanso). Si no queda chofer: "Sin chofer disponible (8 h de volante / 10 h de descanso)".
3. Automatizado: `bunx vitest run src/lib/planner.test.ts` (24 pruebas, incluye volante, descanso, guías, service y margen).

## 4. RLS por rol
| Cuenta | Debe ver | No debe ver |
|---|---|---|
| `chofer@champaqui.test` (Ramón) | `/chofer`: solo sus hojas publicadas | hojas de Silvia, `/coord` |
| `chofer2@champaqui.test` (Silvia) | `/chofer`: solo las suyas (vacío si no tiene) | hojas de Ramón |
| `guia@champaqui.test` | `/guia`: pasajeros de sus salidas | `/coord`, otras salidas |
| `caminante@champaqui.test` | `/mis-reservas`: sus reservas A y E | reservas de otros, `/chofer`, `/coord` |
| `coordinacion@champaqui.test` | todo | — |
Escribir a mano una URL de otro rol (p. ej. `/coord` como caminante) muestra acceso denegado; la base además filtra los datos por RLS (políticas en `0000_esquema_champaqui.sql` y `0003_fix_hojas_lectura_recursion.sql`).

## Archivos SQL
- Esquema, RLS y funciones: `drizzle/migrations/0000`–`0004` (en orden).
- Datos sintéticos: `supabase/seed.sql` (+ cuentas de prueba) y `supabase/datos_actuales.sql`.
- Variables: `.env.example`.
