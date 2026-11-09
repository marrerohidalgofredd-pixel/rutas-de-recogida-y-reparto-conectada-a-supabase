-- Datos de prueba de Champaquí Adventure, tomados del briefing.
-- Nombres de salidas: oferta real del operador. Duraciones, precios, cupos, vehículos, personal y tiempos: de prueba.
-- Contraseña de todas las cuentas de prueba: Champaqui2026!

DELETE FROM public.hojas_ruta WHERE true;
DELETE FROM public.reservas WHERE true;
DELETE FROM public.paquetes WHERE true;
DELETE FROM public.fechas WHERE true;
DELETE FROM public.salidas WHERE true;
DELETE FROM public.distancias WHERE true;
DELETE FROM public.personal WHERE true;
DELETE FROM public.vehiculos WHERE true;
DELETE FROM public.zonas WHERE nombre NOT IN ('Villa General Belgrano','Santa Rosa de Calamuchita','Los Reartes','Villa Berna','La Cumbrecita','Villa Alpina','Puesto Moisés López','Refugio base del Champaquí','Mirador de Yatán');

INSERT INTO public.zonas (nombre, ripio) VALUES
 ('Villa General Belgrano', false), ('Santa Rosa de Calamuchita', false), ('Los Reartes', false),
 ('Villa Berna', false), ('La Cumbrecita', false), ('Villa Alpina', true),
 ('Puesto Moisés López', false), ('Refugio base del Champaquí', false), ('Mirador de Yatán', false)
ON CONFLICT (nombre) DO UPDATE SET ripio = EXCLUDED.ripio;

-- Tabla de minutos y km del briefing. Los pares que no figuran se calculan pasando por Villa General Belgrano.
INSERT INTO public.distancias (zona_a, zona_b, minutos, km) VALUES
 ('Villa General Belgrano','Santa Rosa de Calamuchita',15,13),
 ('Villa General Belgrano','Los Reartes',12,10),
 ('Villa General Belgrano','Villa Berna',30,28),
 ('Villa Berna','La Cumbrecita',12,12),
 ('Villa General Belgrano','Villa Alpina',65,50),
 ('Santa Rosa de Calamuchita','Los Reartes',25,23);

INSERT INTO public.salidas (id, nombre, descripcion, duracion_dias, duracion_horas, hora_inicio, nivel, cupo, minimo, precio, punto_inicio, exige_4x4, dias) VALUES
 ('11111111-0000-0000-0000-000000000001','Quebrada de Yatán','Día completo, de 7:00 a 20:00.',1,13,'07:00','Alto',16,4,95000,'Villa Berna',false,'{}'),
 ('11111111-0000-0000-0000-000000000002','Cascada Escondida y Cerro Wank','Salida de 5 horas.',1,5,'09:00','Medio',12,3,58000,'La Cumbrecita',false,'{}'),
 ('11111111-0000-0000-0000-000000000003','Puesto Moisés López y Cascada Las Petacas','Salida de 7 horas. Se llega por ripio: solo 4x4.',1,7,'08:00','Medio',12,4,72000,'Villa Alpina',true,'{}'),
 ('11111111-0000-0000-0000-000000000004','Arroyo La Puente','Salida de 4 horas.',1,4,'09:30','Bajo',20,4,45000,'Los Reartes',false,'{}'),
 ('11111111-0000-0000-0000-000000000005','Sierras de la Isolina','Camioneta y trekking, 6 horas.',1,6,'08:30','Medio',8,3,88000,'Santa Rosa de Calamuchita',true,'{}'),
 ('11111111-0000-0000-0000-000000000006','Champaquí Clásico','Dos días.',2,8,'08:00','Alto',12,4,240000,'Villa Alpina',true,'{}');

INSERT INTO public.fechas (id, salida_id, fecha, estado, lugares_restantes) VALUES
 ('22222222-0000-0000-0000-000000000001','11111111-0000-0000-0000-000000000003','2026-11-15','Abierta',5),
 ('22222222-0000-0000-0000-000000000002','11111111-0000-0000-0000-000000000002','2026-11-12','Abierta',11),
 ('22222222-0000-0000-0000-000000000003','11111111-0000-0000-0000-000000000001','2026-11-14','Abierta',16),
 ('22222222-0000-0000-0000-000000000004','11111111-0000-0000-0000-000000000004','2026-11-22','Abierta',18),
 ('22222222-0000-0000-0000-000000000005','11111111-0000-0000-0000-000000000005','2026-11-21','Abierta',8),
 ('22222222-0000-0000-0000-000000000006','11111111-0000-0000-0000-000000000006','2026-11-28','Abierta',12),
 ('22222222-0000-0000-0000-000000000007','11111111-0000-0000-0000-000000000003','2026-11-29','Abierta',12);

INSERT INTO public.vehiculos (id, nombre, asientos, carga_max, es_4x4, costo_km, km_ultimo_service, service_fecha) VALUES
 ('33333333-0000-0000-0000-000000000001','Combi',14,150,false,900,0,NULL),
 ('33333333-0000-0000-0000-000000000002','Camioneta 4x4 Sierra',6,350,true,1200,0,NULL),
 ('33333333-0000-0000-0000-000000000003','Camioneta 4x4 Cumbre',4,500,true,1400,0,NULL);

-- Paquetes del domingo: vianda (1 kg) y agua (2 kg) por persona, $6.000 por persona cada uno.
INSERT INTO public.paquetes (id, fecha_id, tipo, kg_unitario, cantidad, punto_entrega, costo) VALUES
 ('44444444-0000-0000-0000-000000000001','22222222-0000-0000-0000-000000000001','Vianda',1,7,'Puesto Moisés López',42000),
 ('44444444-0000-0000-0000-000000000002','22222222-0000-0000-0000-000000000001','Agua',2,7,'Puesto Moisés López',42000);

-- Cuentas de prueba (sin confirmación por correo)
INSERT INTO auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
SELECT '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email, extensions.crypt('Champaqui2026!', extensions.gen_salt('bf')), now(),
 '{"provider":"email","providers":["email"]}', jsonb_build_object('nombre', u.nombre), now(), now(), '', '', '', ''
FROM (VALUES
 ('55555555-0000-0000-0000-000000000001'::uuid,'coordinacion@champaqui.test','Coordinación'),
 ('55555555-0000-0000-0000-000000000002'::uuid,'chofer@champaqui.test','Ramón Aguirre'),
 ('55555555-0000-0000-0000-000000000003'::uuid,'chofer2@champaqui.test','Silvia Paredes'),
 ('55555555-0000-0000-0000-000000000004'::uuid,'guia@champaqui.test','Lautaro Ferreyra'),
 ('55555555-0000-0000-0000-000000000005'::uuid,'caminante@champaqui.test','Caminante de prueba')
) u(id,email,nombre)
ON CONFLICT (id) DO NOTHING;

INSERT INTO auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
SELECT gen_random_uuid(), u.id, u.id::text, jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true), 'email', now(), now(), now()
FROM auth.users u WHERE u.email LIKE '%@champaqui.test'
AND NOT EXISTS (SELECT 1 FROM auth.identities i WHERE i.user_id = u.id);

UPDATE public.profiles p SET nombre = x.n FROM (VALUES
 ('55555555-0000-0000-0000-000000000001'::uuid,'Coordinación'),('55555555-0000-0000-0000-000000000002'::uuid,'Ramón Aguirre'),
 ('55555555-0000-0000-0000-000000000003'::uuid,'Silvia Paredes'),('55555555-0000-0000-0000-000000000004'::uuid,'Lautaro Ferreyra'),
 ('55555555-0000-0000-0000-000000000005'::uuid,'Caminante de prueba')) x(id,n) WHERE p.id = x.id;
UPDATE public.user_roles SET role = 'coordinacion' WHERE user_id = '55555555-0000-0000-0000-000000000001';
UPDATE public.user_roles SET role = 'chofer' WHERE user_id IN ('55555555-0000-0000-0000-000000000002','55555555-0000-0000-0000-000000000003');
UPDATE public.user_roles SET role = 'guia' WHERE user_id = '55555555-0000-0000-0000-000000000004';

INSERT INTO public.personal (id, nombre, tipo, nivel, conduce, user_id) VALUES
 ('66666666-0000-0000-0000-000000000001','Lautaro Ferreyra','guia','Alto',true,'55555555-0000-0000-0000-000000000004'),
 ('66666666-0000-0000-0000-000000000002','Micaela Oviedo','guia','Alto',false,NULL),
 ('66666666-0000-0000-0000-000000000003','Bruno Heredia','guia','Medio',false,NULL),
 ('66666666-0000-0000-0000-000000000004','Ramón Aguirre','chofer','Bajo',true,'55555555-0000-0000-0000-000000000002'),
 ('66666666-0000-0000-0000-000000000005','Silvia Paredes','chofer','Bajo',true,'55555555-0000-0000-0000-000000000003');

-- Caso del domingo: 2 en Santa Rosa, 2 en Villa General Belgrano, 3 en Los Reartes (seña del 30% registrada)
INSERT INTO public.reservas (id, fecha_id, caminante_id, nombre_caminante, telefono, zona_recogida, lugares, estado, sena) VALUES
 ('77777777-0000-0000-0000-000000000001','22222222-0000-0000-0000-000000000001','55555555-0000-0000-0000-000000000005','Reserva A','','Santa Rosa de Calamuchita',2,'Confirmada',43200),
 ('77777777-0000-0000-0000-000000000002','22222222-0000-0000-0000-000000000001',NULL,'Reserva B','','Villa General Belgrano',2,'Confirmada',43200),
 ('77777777-0000-0000-0000-000000000003','22222222-0000-0000-0000-000000000001',NULL,'Reserva C','','Los Reartes',3,'Confirmada',64800),
 ('77777777-0000-0000-0000-000000000004','22222222-0000-0000-0000-000000000002',NULL,'Reserva D','','Villa General Belgrano',1,'Confirmada',17400),
 ('77777777-0000-0000-0000-000000000005','22222222-0000-0000-0000-000000000004','55555555-0000-0000-0000-000000000005','Reserva E','','Los Reartes',2,'Pendiente',0);
UPDATE public.reservas SET retiene_hasta = now() + interval '20 hours' WHERE id = '77777777-0000-0000-0000-000000000005';
