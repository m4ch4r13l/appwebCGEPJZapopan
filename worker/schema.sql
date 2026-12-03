-- ============================================================================
-- Centro Guía EPJ - Zapopan
-- Esquema de Base de Datos para Cloudflare D1 (SQLite)
-- Archivo: worker/schema.sql
-- ============================================================================

PRAGMA foreign_keys = ON;

-- ----------------------------------------------------------------------------
-- 1. CATÁLOGO DE VOCALÍAS / ROLES DEL CENTRO GUÍA (RBAC)
-- Configurable desde el módulo Configuración.
-- rol_permiso controla la matriz RBAC en el Worker y en la UI:
--   - COORDINACION : Acceso total (Admin)
--   - SECRETARIA   : CRUD en Miembros, Encuentros y Asistencia; Lectura en Finanzas
--   - FINANZAS     : CRUD en Finanzas y validación de pagos; Lectura en Miembros y Encuentros
--   - AREA         : Asistencia, lectura de listas en Encuentros y gestión de su carpeta en Archivos
--   - BASE         : Acceso básico de consulta personal
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS vocalias (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre          TEXT NOT NULL UNIQUE,
  descripcion     TEXT,
  rol_permiso     TEXT NOT NULL CHECK (rol_permiso IN ('COORDINACION', 'SECRETARIA', 'FINANZAS', 'AREA', 'BASE')),
  drive_folder_id TEXT, -- Carpeta de área en Google Drive (para Formación, Espiritualidad, Animación, etc.)
  orden_visual    INTEGER NOT NULL DEFAULT 100,
  activa          INTEGER NOT NULL DEFAULT 1 CHECK (activa IN (0, 1)),
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ----------------------------------------------------------------------------
-- 2. CATÁLOGO DE PUESTOS DE SERVICIO EN ENCUENTROS
-- Independiente de la vocalía anual (Rector, Auxiliares, Cocina, Liturgia, Palancas, etc.)
-- Configurable desde el módulo Configuración.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS puestos_servicio (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre      TEXT NOT NULL UNIQUE,
  descripcion TEXT,
  orden       INTEGER NOT NULL DEFAULT 100,
  activo      INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0, 1)),
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ----------------------------------------------------------------------------
-- 3. MIEMBROS (PADRÓN DE DIRIGENTES Y USUARIOS DEL SISTEMA)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS miembros (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre            TEXT NOT NULL,
  apellidos         TEXT NOT NULL,
  apodo             TEXT,
  email             TEXT NOT NULL UNIQUE COLLATE NOCASE,
  telefono          TEXT,
  password_hash     TEXT NOT NULL, -- Formato PBKDF2-SHA256: "iteraciones:saltHex:hashHex"
  vocalia_id        INTEGER NOT NULL,
  es_comite         INTEGER NOT NULL DEFAULT 0 CHECK (es_comite IN (0, 1)),
  activo            INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0, 1)),
  fecha_nacimiento  TEXT,          -- ISO YYYY-MM-DD
  fecha_ingreso     TEXT,          -- ISO YYYY-MM-DD
  encuentro_origen  TEXT,          -- Ej. "Encuentro #38"
  notas             TEXT,
  ultimo_acceso     TEXT,
  created_at        TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at        TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (vocalia_id) REFERENCES vocalias(id) ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_miembros_activo      ON miembros(activo);
CREATE INDEX IF NOT EXISTS idx_miembros_comite      ON miembros(es_comite);
CREATE INDEX IF NOT EXISTS idx_miembros_vocalia     ON miembros(vocalia_id);
CREATE INDEX IF NOT EXISTS idx_miembros_email       ON miembros(email);

-- ----------------------------------------------------------------------------
-- 4. ENCUENTROS (GESTIÓN POR FASES + INTEGRACIÓN AUTOMÁTICA CON DRIVE)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS encuentros (
  id                           INTEGER PRIMARY KEY AUTOINCREMENT,
  numero_edicion               INTEGER NOT NULL UNIQUE,
  nombre                       TEXT NOT NULL,
  lema                         TEXT,
  fecha_inicio                 TEXT NOT NULL, -- ISO YYYY-MM-DD
  fecha_fin                    TEXT NOT NULL, -- ISO YYYY-MM-DD
  sede                         TEXT NOT NULL,
  fase                         TEXT NOT NULL DEFAULT 'Planeación'
                               CHECK (fase IN ('Planeación', 'En Curso', 'Histórico')),
  cuota_viviente               REAL NOT NULL DEFAULT 0 CHECK (cuota_viviente >= 0),
  meta_vivientes               INTEGER NOT NULL DEFAULT 30 CHECK (meta_vivientes >= 0),
  drive_folder_id              TEXT, -- Carpeta raíz del Encuentro creada automáticamente en Drive
  drive_comprobantes_folder_id TEXT, -- Subcarpeta "Comprobantes Vivientes" en Drive
  drive_finanzas_folder_id     TEXT, -- Subcarpeta "Tickets y Finanzas" en Drive
  notas                        TEXT,
  creado_por                   INTEGER,
  created_at                   TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at                   TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (creado_por) REFERENCES miembros(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_encuentros_fase         ON encuentros(fase);
CREATE INDEX IF NOT EXISTS idx_encuentros_fecha_inicio ON encuentros(fecha_inicio);

-- ----------------------------------------------------------------------------
-- 5. EQUIPO DE SERVICIO POR ENCUENTRO (HISTORIAL DE SERVICIOS)
-- Permite consultar en el perfil de cada miembro todos los encuentros y puestos servidos.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS equipo_servicio (
  id                 INTEGER PRIMARY KEY AUTOINCREMENT,
  encuentro_id       INTEGER NOT NULL,
  miembro_id         INTEGER NOT NULL,
  puesto_servicio_id INTEGER NOT NULL,
  notas              TEXT,
  asignado_por       INTEGER,
  created_at         TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (encuentro_id, miembro_id, puesto_servicio_id),
  FOREIGN KEY (encuentro_id)       REFERENCES encuentros(id)       ON DELETE CASCADE,
  FOREIGN KEY (miembro_id)         REFERENCES miembros(id)         ON DELETE CASCADE,
  FOREIGN KEY (puesto_servicio_id) REFERENCES puestos_servicio(id) ON DELETE RESTRICT,
  FOREIGN KEY (asignado_por)       REFERENCES miembros(id)         ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_equipo_encuentro ON equipo_servicio(encuentro_id);
CREATE INDEX IF NOT EXISTS idx_equipo_miembro   ON equipo_servicio(miembro_id);

-- ----------------------------------------------------------------------------
-- 6. VIVIENTES (INSCRITOS EN CADA ENCUENTRO)
-- Incluye alergias, contacto de emergencia, estatus de pago y comprobante en Drive.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS vivientes (
  id                         INTEGER PRIMARY KEY AUTOINCREMENT,
  encuentro_id               INTEGER NOT NULL,
  nombre_completo            TEXT NOT NULL,
  fecha_nacimiento           TEXT,
  sexo                       TEXT CHECK (sexo IN ('M', 'F', 'Otro') OR sexo IS NULL),
  telefono                   TEXT NOT NULL,
  email                      TEXT,
  parroquia_comunidad        TEXT,
  contacto_emergencia_nombre TEXT NOT NULL,
  contacto_emergencia_tel    TEXT NOT NULL,
  alergias_medicas           TEXT DEFAULT 'Ninguna',
  estatus_pago               TEXT NOT NULL DEFAULT 'Pendiente'
                             CHECK (estatus_pago IN ('Pendiente', 'Parcial', 'Pagado', 'Becado')),
  monto_pagado               REAL NOT NULL DEFAULT 0 CHECK (monto_pagado >= 0),
  comprobante_drive_file_id  TEXT, -- file_id en Google Drive del recibo/transferencia
  comprobante_mime_type      TEXT,
  pago_validado_por          INTEGER,
  pago_validado_at           TEXT,
  asistio                    INTEGER NOT NULL DEFAULT 1 CHECK (asistio IN (0, 1)),
  notas                      TEXT,
  registrado_por             INTEGER,
  created_at                 TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at                 TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (encuentro_id)      REFERENCES encuentros(id) ON DELETE CASCADE,
  FOREIGN KEY (pago_validado_por) REFERENCES miembros(id)   ON DELETE SET NULL,
  FOREIGN KEY (registrado_por)    REFERENCES miembros(id)   ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_vivientes_encuentro    ON vivientes(encuentro_id);
CREATE INDEX IF NOT EXISTS idx_vivientes_estatus_pago ON vivientes(estatus_pago);

-- ----------------------------------------------------------------------------
-- 7. FINANZAS (CAJA GENERAL DEL CENTRO GUÍA Y MOVIMIENTOS POR ENCUENTRO)
-- Si encuentro_id IS NULL => Caja General; si tiene valor => Encuentro específico.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS movimientos_financieros (
  id                        INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo                      TEXT NOT NULL CHECK (tipo IN ('Ingreso', 'Egreso')),
  alcance                   TEXT NOT NULL CHECK (alcance IN ('Caja General', 'Encuentro')),
  encuentro_id              INTEGER,
  categoria                 TEXT NOT NULL, -- Ej: Cuotas, Donativos, Alimentos, Casa de Retiro, Papelería, Transporte
  concepto                  TEXT NOT NULL,
  monto                     REAL NOT NULL CHECK (monto > 0),
  metodo_pago               TEXT NOT NULL DEFAULT 'Efectivo'
                            CHECK (metodo_pago IN ('Efectivo', 'Transferencia', 'Tarjeta', 'Otro')),
  fecha_movimiento          TEXT NOT NULL, -- ISO YYYY-MM-DD
  comprobante_drive_file_id TEXT,          -- file_id del ticket/PDF subido a Google Drive
  comprobante_nombre        TEXT,
  comprobante_mime_type     TEXT,
  viviente_id               INTEGER,       -- Opcional: vinculación si el ingreso proviene de un pago de viviente
  registrado_por            INTEGER NOT NULL,
  anulado                   INTEGER NOT NULL DEFAULT 0 CHECK (anulado IN (0, 1)),
  motivo_anulacion          TEXT,
  notas                     TEXT,
  created_at                TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at                TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (
    (alcance = 'Caja General' AND encuentro_id IS NULL) OR
    (alcance = 'Encuentro'    AND encuentro_id IS NOT NULL)
  ),
  FOREIGN KEY (encuentro_id)   REFERENCES encuentros(id) ON DELETE RESTRICT,
  FOREIGN KEY (viviente_id)    REFERENCES vivientes(id)  ON DELETE SET NULL,
  FOREIGN KEY (registrado_por) REFERENCES miembros(id)   ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_finanzas_fecha      ON movimientos_financieros(fecha_movimiento);
CREATE INDEX IF NOT EXISTS idx_finanzas_tipo       ON movimientos_financieros(tipo);
CREATE INDEX IF NOT EXISTS idx_finanzas_encuentro  ON movimientos_financieros(encuentro_id);
CREATE INDEX IF NOT EXISTS idx_finanzas_anulado    ON movimientos_financieros(anulado);

-- ----------------------------------------------------------------------------
-- 8. REUNIONES Y ASISTENCIA SEMANAL
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reuniones (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  titulo      TEXT NOT NULL,
  tipo        TEXT NOT NULL CHECK (tipo IN ('Formación', 'Planeación', 'Convivencia', 'Comité', 'Otra')),
  fecha       TEXT NOT NULL, -- ISO YYYY-MM-DD
  hora_inicio TEXT,          -- Ej. "19:30"
  lugar       TEXT,
  descripcion TEXT,
  solo_comite INTEGER NOT NULL DEFAULT 0 CHECK (solo_comite IN (0, 1)),
  creado_por  INTEGER,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (creado_por) REFERENCES miembros(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_reuniones_fecha ON reuniones(fecha);
CREATE INDEX IF NOT EXISTS idx_reuniones_tipo  ON reuniones(tipo);

CREATE TABLE IF NOT EXISTS asistencias (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  reunion_id     INTEGER NOT NULL,
  miembro_id     INTEGER NOT NULL,
  estado         TEXT NOT NULL CHECK (estado IN ('Presente', 'Retardo', 'Justificado', 'Falta')),
  observaciones  TEXT,
  registrado_por INTEGER,
  updated_at     TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (reunion_id, miembro_id),
  FOREIGN KEY (reunion_id)     REFERENCES reuniones(id) ON DELETE CASCADE,
  FOREIGN KEY (miembro_id)     REFERENCES miembros(id)  ON DELETE CASCADE,
  FOREIGN KEY (registrado_por) REFERENCES miembros(id)  ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_asistencias_reunion ON asistencias(reunion_id);
CREATE INDEX IF NOT EXISTS idx_asistencias_miembro ON asistencias(miembro_id);

-- ----------------------------------------------------------------------------
-- 9. ÍNDICE / METADATOS DE ARCHIVOS EN GOOGLE DRIVE
-- Facilita auditoría, búsqueda instantánea y control de carpetas por vocalía.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS archivos_drive (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  drive_file_id    TEXT NOT NULL UNIQUE,
  nombre           TEXT NOT NULL,
  mime_type        TEXT NOT NULL,
  tamano_bytes     INTEGER DEFAULT 0,
  parent_folder_id TEXT NOT NULL,
  es_carpeta       INTEGER NOT NULL DEFAULT 0 CHECK (es_carpeta IN (0, 1)),
  modulo_origen    TEXT NOT NULL DEFAULT 'General'
                   CHECK (modulo_origen IN ('General', 'Encuentro', 'Finanzas', 'Viviente', 'Area', 'Respaldo')),
  entidad_id       INTEGER, -- ID del encuentro, movimiento o viviente relacionado
  vocalia_id       INTEGER, -- Área propietaria (para permisos de Formación/Espiritualidad/Animación)
  subido_por       INTEGER,
  created_at       TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (vocalia_id) REFERENCES vocalias(id) ON DELETE SET NULL,
  FOREIGN KEY (subido_por) REFERENCES miembros(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_archivos_parent  ON archivos_drive(parent_folder_id);
CREATE INDEX IF NOT EXISTS idx_archivos_modulo  ON archivos_drive(modulo_origen, entidad_id);
CREATE INDEX IF NOT EXISTS idx_archivos_vocalia ON archivos_drive(vocalia_id);

-- ----------------------------------------------------------------------------
-- 10. CONFIGURACIÓN GLOBAL Y BITÁCORA DE RESPALDOS D1 -> DRIVE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS configuracion (
  clave       TEXT PRIMARY KEY,
  valor       TEXT NOT NULL,
  descripcion TEXT,
  updated_by  INTEGER,
  updated_at  TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (updated_by) REFERENCES miembros(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS respaldos_log (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  formato        TEXT NOT NULL CHECK (formato IN ('JSON', 'CSV')),
  drive_file_id  TEXT NOT NULL,
  nombre_archivo TEXT NOT NULL,
  tamano_bytes   INTEGER DEFAULT 0,
  generado_por   INTEGER,
  created_at     TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (generado_por) REFERENCES miembros(id) ON DELETE SET NULL
);

-- ----------------------------------------------------------------------------
-- 11. VISTAS SQL PARA CONSULTAS RÁPIDAS DEL DASHBOARD Y REPORTES
-- ----------------------------------------------------------------------------

-- Cálculo automático de porcentaje de asistencia por miembro
-- (Presente y Retardo cuentan como asistencia efectiva; Justificado se excluye del denominador o se reporta aparte)
CREATE VIEW IF NOT EXISTS v_asistencia_miembros AS
SELECT
  m.id AS miembro_id,
  m.nombre,
  m.apellidos,
  m.activo,
  m.es_comite,
  v.nombre AS vocalia,
  COUNT(a.id) AS total_registros,
  SUM(CASE WHEN a.estado = 'Presente'    THEN 1 ELSE 0 END) AS total_presentes,
  SUM(CASE WHEN a.estado = 'Retardo'     THEN 1 ELSE 0 END) AS total_retardos,
  SUM(CASE WHEN a.estado = 'Justificado' THEN 1 ELSE 0 END) AS total_justificados,
  SUM(CASE WHEN a.estado = 'Falta'       THEN 1 ELSE 0 END) AS total_faltas,
  CASE
    WHEN SUM(CASE WHEN a.estado IN ('Presente', 'Retardo', 'Falta') THEN 1 ELSE 0 END) = 0 THEN 0.0
    ELSE ROUND(
      (SUM(CASE WHEN a.estado IN ('Presente', 'Retardo') THEN 1.0 ELSE 0.0 END) * 100.0) /
      SUM(CASE WHEN a.estado IN ('Presente', 'Retardo', 'Falta') THEN 1.0 ELSE 0.0 END),
      1
    )
  END AS porcentaje_asistencia
FROM miembros m
JOIN vocalias v ON v.id = m.vocalia_id
LEFT JOIN asistencias a ON a.miembro_id = m.id
GROUP BY m.id;

-- Resumen financiero mensual (solo movimientos vigentes)
CREATE VIEW IF NOT EXISTS v_balance_mensual AS
SELECT
  strftime('%Y-%m', fecha_movimiento) AS mes,
  alcance,
  encuentro_id,
  SUM(CASE WHEN tipo = 'Ingreso' THEN monto ELSE 0 END) AS total_ingresos,
  SUM(CASE WHEN tipo = 'Egreso'  THEN monto ELSE 0 END) AS total_egresos,
  SUM(CASE WHEN tipo = 'Ingreso' THEN monto ELSE -monto END) AS balance_neto
FROM movimientos_financieros
WHERE anulado = 0
GROUP BY strftime('%Y-%m', fecha_movimiento), alcance, encuentro_id;

-- ----------------------------------------------------------------------------
-- 12. DATOS SEMILLA (SEED) INICIALES
-- ----------------------------------------------------------------------------
INSERT OR IGNORE INTO vocalias (nombre, descripcion, rol_permiso, orden_visual) VALUES
  ('Coordinación',              'Dirección general y administración total del Centro Guía',       'COORDINACION', 1),
  ('Secretaría',                'Control de padrón de miembros, encuentros y actas/asistencias',  'SECRETARIA',   2),
  ('Administración / Finanzas', 'Tesorería, ingresos, egresos y validación de pagos',             'FINANZAS',     3),
  ('Formación',                 'Plan de formación doctrinal y humana de dirigentes',             'AREA',         4),
  ('Espiritualidad',            'Vida de oración, liturgia y acompañamiento espiritual',          'AREA',         5),
  ('Animación / Promoción',     'Difusión, convivencia, palancas y promoción de encuentros',      'AREA',         6),
  ('Dirigente Base',            'Dirigente activo colaborador del Centro Guía',                   'BASE',         7);

INSERT OR IGNORE INTO puestos_servicio (nombre, descripcion, orden) VALUES
  ('Rector / Rectora',       'Responsable general del equipo de servicio del Encuentro', 1),
  ('Auxiliar de Rectoría',   'Apoyo directo a la coordinación y tiempos del retiro',     2),
  ('Cocina y Alimentos',     'Preparación y logística de alimentos y refrigerios',       3),
  ('Liturgia y Capilla',     'Ambientación espiritual, cantos, horarios de oración',     4),
  ('Palancas',               'Recepción, clasificación y entrega de palancas',           5),
  ('Logística y Aseo',       'Montaje de salones, sonido, materiales y orden general',   6),
  ('Rollista / Expositor',   'Impartición de rollos y acompañamiento de mesas',         7),
  ('Botiquín / Enfermería',  'Atención de primeros auxilios y control de alergias',      8);

INSERT OR IGNORE INTO configuracion (clave, valor, descripcion) VALUES
  ('centro_nombre',             'Centro Guía EPJ - Zapopan', 'Nombre institucional mostrado en encabezados y reportes'),
  ('moneda',                    'MXN',                       'Moneda predeterminada para movimientos financieros'),
  ('drive_carpeta_encuentros',  '',                          'ID opcional de subcarpeta Encuentros dentro de la carpeta maestra'),
  ('drive_carpeta_finanzas',    '',                          'ID opcional de subcarpeta Finanzas dentro de la carpeta maestra'),
  ('drive_carpeta_respaldos',   '',                          'ID opcional de subcarpeta Respaldos dentro de la carpeta maestra');
