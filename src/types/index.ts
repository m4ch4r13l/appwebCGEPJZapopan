export type RolPermiso = 'COORDINACION' | 'SECRETARIA' | 'FINANZAS' | 'AREA' | 'BASE';

export type ModuleId =
  | 'dashboard'
  | 'miembros'
  | 'encuentros'
  | 'finanzas'
  | 'asistencia'
  | 'archivos'
  | 'configuracion';

export interface Vocalia {
  id: number;
  nombre: string;
  descripcion: string;
  rol_permiso: RolPermiso;
  drive_folder_id?: string | null;
  orden_visual: number;
  activa: boolean;
}

export interface PuestoServicio {
  id: number;
  nombre: string;
  descripcion: string;
  orden: number;
  activo: boolean;
}

export type CargoVocalia = 'Encargado' | 'Sub-encargado' | 'Ninguno';

export interface Miembro {
  id: number;
  nombre: string;
  apellidos: string;
  apodo?: string;
  email: string;
  telefono: string;
  vocalia_id: number;
  cargo_vocalia: CargoVocalia;
  pin: string;
  es_comite: boolean;
  activo: boolean;
  fecha_nacimiento?: string;
  fecha_ingreso: string;
  encuentro_origen: string;
  notas?: string;
}

export type FaseEncuentro = 'Planeación' | 'En Curso' | 'Histórico';

export interface Encuentro {
  id: number;
  numero_edicion: number;
  nombre: string;
  lema: string;
  fecha_inicio: string;
  fecha_fin: string;
  sede: string;
  fase: FaseEncuentro;
  cuota_viviente: number;
  meta_vivientes: number;
  drive_folder_id: string;
  drive_comprobantes_folder_id: string;
  drive_finanzas_folder_id: string;
  notas?: string;
}

export interface EquipoServicio {
  id: number;
  encuentro_id: number;
  miembro_id: number;
  puesto_servicio_id: number;
  notas?: string;
}

export type EstatusPago = 'Pendiente' | 'Parcial' | 'Pagado' | 'Becado';

export interface Viviente {
  id: number;
  encuentro_id: number;
  nombre_completo: string;
  fecha_nacimiento?: string;
  sexo?: 'M' | 'F' | 'Otro';
  telefono: string;
  email?: string;
  parroquia_comunidad?: string;
  contacto_emergencia_nombre: string;
  contacto_emergencia_tel: string;
  alergias_medicas: string;
  estatus_pago: EstatusPago;
  monto_pagado: number;
  comprobante_drive_file_id?: string | null;
  pago_validado_por?: number | null;
  pago_validado_at?: string | null;
  asistio: boolean;
  notas?: string;
}

export type TipoMovimiento = 'Ingreso' | 'Egreso';
export type AlcanceFinanciero = 'Caja General' | 'Encuentro';
export type MetodoPago = 'Efectivo' | 'Transferencia' | 'Tarjeta' | 'Otro';

export interface MovimientoFinanciero {
  id: number;
  tipo: TipoMovimiento;
  alcance: AlcanceFinanciero;
  encuentro_id: number | null;
  categoria: string;
  concepto: string;
  monto: number;
  metodo_pago: MetodoPago;
  fecha_movimiento: string;
  comprobante_drive_file_id?: string | null;
  comprobante_nombre?: string | null;
  registrado_por: number;
  anulado: boolean;
  motivo_anulacion?: string;
  notas?: string;
}

export type TipoReunion = 'Formación' | 'Planeación' | 'Convivencia' | 'Comité' | 'Otra';

export interface Reunion {
  id: number;
  titulo: string;
  tipo: TipoReunion;
  fecha: string;
  hora_inicio: string;
  lugar: string;
  descripcion?: string;
  solo_comite: boolean;
}

export type EstadoAsistencia = 'Presente' | 'Retardo' | 'Justificado' | 'Falta';

export interface Asistencia {
  id: number;
  reunion_id: number;
  miembro_id: number;
  estado: EstadoAsistencia;
  observaciones?: string;
}

export type ModuloOrigenDrive =
  | 'General'
  | 'Encuentro'
  | 'Finanzas'
  | 'Viviente'
  | 'Area'
  | 'Respaldo';

export interface ArchivoDrive {
  id: number;
  drive_file_id: string;
  nombre: string;
  mime_type: string;
  tamano_bytes: number;
  parent_folder_id: string;
  es_carpeta: boolean;
  modulo_origen: ModuloOrigenDrive;
  entidad_id?: number | null;
  vocalia_id?: number | null;
  subido_por: number;
  created_at: string;
  preview_url?: string;
  preview_text?: string;
}

export interface RespaldoLog {
  id: number;
  formato: 'JSON' | 'CSV';
  drive_file_id: string;
  nombre_archivo: string;
  tamano_bytes: number;
  generado_por: number;
  created_at: string;
}

export interface AppState {
  currentUserId: number | null;
  vocalias: Vocalia[];
  puestosServicio: PuestoServicio[];
  miembros: Miembro[];
  encuentros: Encuentro[];
  equipoServicio: EquipoServicio[];
  vivientes: Viviente[];
  movimientos: MovimientoFinanciero[];
  reuniones: Reunion[];
  asistencias: Asistencia[];
  archivos: ArchivoDrive[];
  respaldos: RespaldoLog[];
}
