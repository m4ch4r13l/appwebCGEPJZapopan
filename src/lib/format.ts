import type { Asistencia } from '../types';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDateShort(isoDate: string): string {
  if (!isoDate) return '—';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function daysUntil(isoDate: string, referenceIso = '2026-12-02'): number {
  const [ry, rm, rd] = referenceIso.split('-').map(Number);
  const [ty, tm, td] = isoDate.split('-').map(Number);
  const ref = new Date(ry, rm - 1, rd);
  const target = new Date(ty, tm - 1, td);
  return Math.ceil((target.getTime() - ref.getTime()) / (1000 * 60 * 60 * 24));
}

export interface AttendanceStats {
  total: number;
  presentes: number;
  retardos: number;
  justificados: number;
  faltas: number;
  porcentaje: number;
}

export function computeMemberAttendance(
  miembroId: number,
  asistencias: Asistencia[]
): AttendanceStats {
  const rows = asistencias.filter((a) => a.miembro_id === miembroId);
  let presentes = 0;
  let retardos = 0;
  let justificados = 0;
  let faltas = 0;

  for (const r of rows) {
    if (r.estado === 'Presente') presentes++;
    else if (r.estado === 'Retardo') retardos++;
    else if (r.estado === 'Justificado') justificados++;
    else if (r.estado === 'Falta') faltas++;
  }

  const evaluables = presentes + retardos + faltas;
  const porcentaje = evaluables === 0 ? 0 : Math.round(((presentes + retardos) / evaluables) * 1000) / 10;

  return {
    total: rows.length,
    presentes,
    retardos,
    justificados,
    faltas,
    porcentaje,
  };
}
