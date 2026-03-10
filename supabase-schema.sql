-- ═══════════════════════════════════════════════════════════
-- WatchControl — Schema para Supabase
-- Ejecuta este SQL completo en: Supabase → SQL Editor → New Query
-- ═══════════════════════════════════════════════════════════

-- 1. PRODUCTOS (Catálogo maestro)
CREATE TABLE productos (
  id TEXT PRIMARY KEY,
  marca TEXT NOT NULL,
  modelo TEXT NOT NULL,
  ref TEXT DEFAULT '',
  categoria TEXT DEFAULT 'Cuarzo',
  segmento TEXT DEFAULT 'Entrada',
  mat_caja TEXT DEFAULT '',
  mat_correa TEXT DEFAULT '',
  diametro NUMERIC DEFAULT 0,
  resist_agua TEXT DEFAULT '',
  costo NUMERIC DEFAULT 0,
  venta NUMERIC DEFAULT 0,
  estado TEXT DEFAULT 'Activo',
  notas TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. INVENTARIO (pieza por pieza)
CREATE TABLE inventario (
  id TEXT PRIMARY KEY,
  id_producto TEXT REFERENCES productos(id),
  num_serie TEXT DEFAULT '',
  id_compra TEXT DEFAULT '',
  costo NUMERIC DEFAULT 0,
  fecha_ingreso DATE DEFAULT CURRENT_DATE,
  ubicacion TEXT DEFAULT 'Vitrina A',
  condicion TEXT DEFAULT 'Nuevo',
  estado TEXT DEFAULT 'Disponible',
  id_venta TEXT DEFAULT '',
  fecha_venta DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. PROVEEDORES
CREATE TABLE proveedores (
  id TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  contacto TEXT DEFAULT '',
  tel TEXT DEFAULT '',
  email TEXT DEFAULT '',
  pais TEXT DEFAULT '',
  marcas TEXT DEFAULT '',
  plazo INTEGER DEFAULT 0,
  cond_pago TEXT DEFAULT 'Contado',
  moneda TEXT DEFAULT 'USD',
  calif INTEGER DEFAULT 3,
  estado TEXT DEFAULT 'Activo',
  notas TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. COMPRAS
CREATE TABLE compras (
  id TEXT PRIMARY KEY,
  fecha DATE DEFAULT CURRENT_DATE,
  id_prov TEXT REFERENCES proveedores(id),
  id_producto TEXT REFERENCES productos(id),
  cantidad INTEGER DEFAULT 1,
  costo_unit NUMERIC DEFAULT 0,
  envio NUMERIC DEFAULT 0,
  met_pago TEXT DEFAULT 'Transferencia',
  fecha_recep DATE,
  estado TEXT DEFAULT 'Pendiente',
  fact_ref TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. CLIENTES
CREATE TABLE clientes (
  id TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  tel TEXT DEFAULT '',
  email TEXT DEFAULT '',
  tipo_doc TEXT DEFAULT 'DNI',
  num_doc TEXT DEFAULT '',
  ciudad TEXT DEFAULT '',
  canal TEXT DEFAULT '',
  fecha_reg DATE DEFAULT CURRENT_DATE,
  notas TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. VENTAS
CREATE TABLE ventas (
  id TEXT PRIMARY KEY,
  fecha DATE DEFAULT CURRENT_DATE,
  id_cliente TEXT REFERENCES clientes(id),
  id_unidad TEXT DEFAULT '',
  id_producto TEXT REFERENCES productos(id),
  precio_lista NUMERIC DEFAULT 0,
  descuento NUMERIC DEFAULT 0,
  met_pago TEXT DEFAULT 'Efectivo',
  canal TEXT DEFAULT '',
  vendedor TEXT DEFAULT '',
  estado TEXT DEFAULT 'Completada',
  fact_ref TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. GASTOS
CREATE TABLE gastos (
  id TEXT PRIMARY KEY,
  fecha DATE DEFAULT CURRENT_DATE,
  categoria TEXT DEFAULT 'Otros',
  descripcion TEXT DEFAULT '',
  monto NUMERIC DEFAULT 0,
  met_pago TEXT DEFAULT 'Efectivo',
  recurrente TEXT DEFAULT 'No',
  comp_ref TEXT DEFAULT '',
  notas TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. SERVICIOS
CREATE TABLE servicios (
  id TEXT PRIMARY KEY,
  fecha_ing DATE DEFAULT CURRENT_DATE,
  id_cliente TEXT REFERENCES clientes(id),
  tipo TEXT DEFAULT 'Batería',
  marca_reloj TEXT DEFAULT '',
  descripcion TEXT DEFAULT '',
  costo_mat NUMERIC DEFAULT 0,
  precio_cobrado NUMERIC DEFAULT 0,
  fecha_entrega DATE,
  estado TEXT DEFAULT 'En proceso',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ═══════════════════════════════════════════════════════════
-- PERMISOS: Permitir lectura y escritura pública (sin auth)
-- Ideal para uso interno de negocio pequeño
-- ═══════════════════════════════════════════════════════════

ALTER TABLE productos ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventario ENABLE ROW LEVEL SECURITY;
ALTER TABLE proveedores ENABLE ROW LEVEL SECURITY;
ALTER TABLE compras ENABLE ROW LEVEL SECURITY;
ALTER TABLE clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE ventas ENABLE ROW LEVEL SECURITY;
ALTER TABLE gastos ENABLE ROW LEVEL SECURITY;
ALTER TABLE servicios ENABLE ROW LEVEL SECURITY;

-- Políticas de acceso público (lectura + escritura para todos)
CREATE POLICY "public_all" ON productos FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "public_all" ON inventario FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "public_all" ON proveedores FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "public_all" ON compras FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "public_all" ON clientes FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "public_all" ON ventas FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "public_all" ON gastos FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "public_all" ON servicios FOR ALL USING (true) WITH CHECK (true);

-- ═══════════════════════════════════════════════════════════
-- DATOS DE EJEMPLO (opcional, puedes borrar esta sección)
-- ═══════════════════════════════════════════════════════════

INSERT INTO productos VALUES
  ('REL-001','Casio','G-Shock GA-2100','GA-2100-1A1','Cuarzo','Entrada','Resina','Resina',45.4,'200m',65,120,'Activo','CasiOak - Bestseller',NOW()),
  ('REL-002','Seiko','Presage Cocktail','SRPB41J1','Automático','Medio','Acero inoxidable','Cuero',40.5,'50m',220,420,'Activo','Esfera azul Manhattan',NOW()),
  ('REL-003','Tissot','PRX Powermatic 80','T137.407.11.041.00','Automático','Premium','Acero inoxidable','Acero',40,'100m',350,650,'Activo','Alta demanda 2025',NOW());

INSERT INTO proveedores VALUES
  ('PROV-001','Casio Perú Distribuidor','María López','+51 999 111 222','ventas@casiodist.pe','Perú','Casio, G-Shock',7,'50% adelanto, 50% entrega','USD',5,'Activo','Distribuidor autorizado',NOW()),
  ('PROV-002','Seiko Latin America','Carlos Ruiz','+1 305 555 1234','orders@seikolat.com','USA','Seiko, Orient',21,'100% adelanto','USD',4,'Activo','Envío desde Miami',NOW());

INSERT INTO compras VALUES
  ('COM-001','2025-01-05','PROV-001','REL-001',5,65,25,'Transferencia','2025-01-12','Recibido','FAC-001-2025',NOW()),
  ('COM-002','2025-01-20','PROV-002','REL-003',3,350,80,'Transferencia','2025-02-01','Recibido','FAC-002-2025',NOW());

INSERT INTO inventario VALUES
  ('U-00001','REL-001','SN-GA21-001A','COM-001',65,'2025-01-15','Vitrina A','Nuevo','Disponible','','',NOW()),
  ('U-00002','REL-001','SN-GA21-002B','COM-001',65,'2025-01-15','Vitrina A','Nuevo','Vendido','VTA-001','2025-02-10',NOW()),
  ('U-00003','REL-002','SN-SRPB41-01','COM-001',220,'2025-01-15','Vitrina B','Nuevo','Disponible','','',NOW()),
  ('U-00004','REL-003','SN-T137-0001','COM-002',350,'2025-02-01','Vitrina A','Nuevo','Disponible','','',NOW()),
  ('U-00005','REL-001','SN-GA21-003C','COM-001',65,'2024-10-05','Bodega','Nuevo','Disponible','','',NOW());

INSERT INTO clientes VALUES
  ('CLI-001','Carlos Mendoza','+51 987 654 321','carlos.m@email.com','DNI','12345678','Lima','Instagram','2025-01-05','Colecciona G-Shock',NOW()),
  ('CLI-002','Ana García Torres','+51 912 345 678','ana.garcia@email.com','DNI','87654321','Arequipa','Referido','2025-01-20','',NOW()),
  ('CLI-003','Roberto Díaz','+51 945 678 123','r.diaz@empresa.com','RUC','20123456789','Lima','Web propia','2025-02-10','Compra para regalos corporativos',NOW());

INSERT INTO ventas VALUES
  ('VTA-001','2025-02-10','CLI-001','U-00002','REL-001',120,0,'Yape','Instagram','Ana','Completada','BOL-001-2025',NOW()),
  ('VTA-002','2025-03-05','CLI-003','U-00006','REL-003',650,10,'Transferencia','Web propia','Online','Completada','FAC-001-2025',NOW());

INSERT INTO gastos VALUES
  ('GAS-001','2025-01-01','Alquiler','Alquiler local enero 2025',1500,'Transferencia','Sí','REC-ALQ-01','',NOW()),
  ('GAS-002','2025-01-05','Publicidad','Campaña Instagram enero',200,'Tarjeta crédito','Sí','COMP-PUB-01','',NOW()),
  ('GAS-003','2025-02-01','Alquiler','Alquiler local febrero 2025',1500,'Transferencia','Sí','REC-ALQ-02','',NOW()),
  ('GAS-004','2025-02-05','Personal','Sueldo vendedor febrero',800,'Transferencia','Sí','PLN-PER-02','',NOW());

INSERT INTO servicios VALUES
  ('SVC-001','2025-02-20','CLI-001','Batería','Casio','Cambio batería SR626SW',2,15,'2025-02-20','Entregado',NOW()),
  ('SVC-002','2025-03-01','CLI-003','Correa','Seiko','Cambio correa cuero 20mm',12,35,'2025-03-02','Entregado',NOW());
