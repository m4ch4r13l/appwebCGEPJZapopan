import React, { useMemo, useState } from 'react';
import {
  Anchor,
  ArrowRight,
  ClipboardCheck,
  FolderOpen,
  Users,
  Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CASA_RETIRO_IMG } from '../data/mockData';
import {
  computeMemberAttendance,
  daysUntil,
  formatCurrency,
  formatDateShort,
} from '../lib/format';
import type { ModuleId } from '../types';

interface DashboardViewProps {
  onNavigate: (module: ModuleId, options?: { folderId?: string; encuentroId?: number }) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const { state, currentUser, currentVocalia, permissions } = useApp();
  const [heroImgError, setHeroImgError] = useState(false);

  // Current month (2026-12 based on mock data timeline, or latest active month)
  const currentMonthPrefix = '2026-12';
  const monthFinance = useMemo(() => {
    const valid = state.movimientos.filter(
      (m) => !m.anulado && m.fecha_movimiento.startsWith(currentMonthPrefix)
    );
    const ingresos = valid
      .filter((m) => m.tipo === 'Ingreso')
      .reduce((acc, m) => acc + m.monto, 0);
    const egresos = valid
      .filter((m) => m.tipo === 'Egreso')
      .reduce((acc, m) => acc + m.monto, 0);
    return { ingresos, egresos, balance: ingresos - egresos, count: valid.length };
  }, [state.movimientos]);

  const nextEncuentro = useMemo(() => {
    const active = state.encuentros.filter((e) => e.fase !== 'Histórico');
    if (active.length === 0) return state.encuentros[0] ?? null;
    return [...active].sort((a, b) => a.fecha_inicio.localeCompare(b.fecha_inicio))[0];
  }, [state.encuentros]);

  const nextEncuentroStats = useMemo(() => {
    if (!nextEncuentro) return null;
    const vivs = state.vivientes.filter((v) => v.encuentro_id === nextEncuentro.id);
    const pagados = vivs.filter((v) => v.estatus_pago === 'Pagado' || v.estatus_pago === 'Becado').length;
    const equipo = state.equipoServicio.filter((eq) => eq.encuentro_id === nextEncuentro.id).length;
    const dias = daysUntil(nextEncuentro.fecha_inicio);
    return {
      inscritos: vivs.length,
      pagados,
      equipo,
      dias,
      progreso: nextEncuentro.meta_vivientes > 0
        ? Math.min(100, Math.round((vivs.length / nextEncuentro.meta_vivientes) * 100))
        : 0,
    };
  }, [nextEncuentro, state.vivientes, state.equipoServicio]);

  const memberSummary = useMemo(() => {
    const activos = state.miembros.filter((m) => m.activo);
    const comite = activos.filter((m) => m.es_comite);
    const avgAttendance =
      activos.length === 0
        ? 0
        : Math.round(
            (activos.reduce(
              (acc, m) => acc + computeMemberAttendance(m.id, state.asistencias).porcentaje,
              0
            ) /
              activos.length) *
              10
          ) / 10;
    return {
      activos: activos.length,
      total: state.miembros.length,
      comite: comite.length,
      avgAttendance,
    };
  }, [state.miembros, state.asistencias]);

  const recentMovements = useMemo(
    () =>
      state.movimientos
        .filter((m) => !m.anulado)
        .sort((a, b) => b.fecha_movimiento.localeCompare(a.fecha_movimiento))
        .slice(0, 5),
    [state.movimientos]
  );

  const recentReuniones = useMemo(
    () => [...state.reuniones].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 4),
    [state.reuniones]
  );

  return (
    <div className="space-y-8">
      {/* Page Title & Contextual Intro */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0F294A] sm:text-3xl">
            Resumen operativo
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Bienvenido, {currentUser.nombre}. Estás operando con permisos de{' '}
            <span className="font-medium text-slate-900">{currentVocalia.nombre}</span> —{' '}
            {permissions.roleSummary}
          </p>
        </div>
        <div className="text-xs font-mono text-slate-500 tabular-nums whitespace-nowrap">
          Corte: Diciembre 2026
        </div>
      </div>

      {/* 4-Column Executive KPI Strip */}
      <section aria-label="Indicadores clave" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* KPI 1: Balance Financiero del Mes */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Balance de diciembre</span>
            <Wallet className="h-4 w-4 text-[#0F294A]" />
          </div>
          {permissions.canViewFinanzas ? (
            <>
              <div
                className={`mt-3 font-mono text-2xl font-semibold tabular-nums ${
                  monthFinance.balance >= 0 ? 'text-[#0F294A]' : 'text-rose-700'
                }`}
              >
                {formatCurrency(monthFinance.balance)}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600 font-mono tabular-nums">
                <span className="text-emerald-700">+{formatCurrency(monthFinance.ingresos)}</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="text-rose-700">-{formatCurrency(monthFinance.egresos)}</span>
              </div>
            </>
          ) : (
            <>
              <div className="mt-3 text-lg font-semibold text-slate-800">Solo tesorería</div>
              <p className="mt-2 text-xs text-slate-500">
                Visible para Coordinación, Secretaría y Finanzas.
              </p>
            </>
          )}
        </div>

        {/* KPI 2: Próximo Encuentro */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Próximo encuentro</span>
            <Anchor className="h-4 w-4 text-[#D4AF37]" />
          </div>
          {nextEncuentro && nextEncuentroStats ? (
            <>
              <div className="mt-3 font-mono text-2xl font-semibold text-[#0F294A] tabular-nums">
                {nextEncuentroStats.dias > 0
                  ? `${nextEncuentroStats.dias} días`
                  : nextEncuentroStats.dias === 0
                    ? 'Hoy inicia'
                    : 'Finalizado'}
              </div>
              <div className="mt-2 flex items-center gap-2 text-xs text-slate-600 tabular-nums">
                <span>{nextEncuentro.nombre}</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>
                  {nextEncuentroStats.inscritos}/{nextEncuentro.meta_vivientes} vivientes
                </span>
              </div>
            </>
          ) : (
            <div className="mt-3 text-sm text-slate-500">Sin encuentros programados</div>
          )}
        </div>

        {/* KPI 3: Dirigentes Activos */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Dirigentes activos</span>
            <Users className="h-4 w-4 text-[#0F294A]" />
          </div>
          <div className="mt-3 font-mono text-2xl font-semibold text-[#0F294A] tabular-nums">
            {memberSummary.activos}
            <span className="ml-1.5 text-sm font-normal text-slate-400">
              / {memberSummary.total}
            </span>
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-slate-600 tabular-nums">
            <span>{memberSummary.comite} en Comité</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>{memberSummary.activos - memberSummary.comite} dirigentes base</span>
          </div>
        </div>

        {/* KPI 4: Asistencia Promedio */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Asistencia promedio</span>
            <ClipboardCheck className="h-4 w-4 text-[#0F294A]" />
          </div>
          <div className="mt-3 font-mono text-2xl font-semibold text-[#0F294A] tabular-nums">
            {memberSummary.avgAttendance}%
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-slate-600 tabular-nums">
            <span>{state.reuniones.length} reuniones registradas</span>
          </div>
        </div>
      </section>

      {/* Main Focal Row: Próximo Encuentro + Accesos Rápidos */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        {/* Focal Anchor: Próximo Encuentro */}
        {nextEncuentro && nextEncuentroStats && (
          <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-7">
            <div className="relative h-52 w-full bg-[#0F294A] overflow-hidden">
              {!heroImgError ? (
                <img
                  src={CASA_RETIRO_IMG}
                  alt={nextEncuentro.sede}
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0F294A] to-[#183B66] text-white/80">
                  <Anchor className="h-10 w-10 text-[#D4AF37]" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0F294A]/90 via-[#0F294A]/35 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                <div className="flex items-center gap-2 text-xs text-slate-200">
                  <span className="font-medium text-[#D4AF37]">Fase: {nextEncuentro.fase}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {formatDateShort(nextEncuentro.fecha_inicio)} al{' '}
                    {formatDateShort(nextEncuentro.fecha_fin)}
                  </span>
                </div>
                <h2 className="mt-1 text-xl font-semibold tracking-tight">
                  {nextEncuentro.nombre}
                </h2>
                <p className="mt-0.5 text-sm text-slate-200">“{nextEncuentro.lema}”</p>
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between p-5">
              <div className="space-y-4">
                <div className="text-sm text-slate-600">{nextEncuentro.sede}</div>

                <div>
                  <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5">
                    <span>Avance de vivientes inscritos</span>
                    <span className="font-mono font-medium text-[#0F294A] tabular-nums">
                      {nextEncuentroStats.inscritos} de {nextEncuentro.meta_vivientes} (
                      {nextEncuentroStats.progreso}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full bg-[#0F294A] transition-all"
                      style={{ width: `${nextEncuentroStats.progreso}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 divide-x divide-slate-200 border-t border-slate-100 pt-4 text-center sm:text-left">
                  <div className="pr-3">
                    <div className="text-xs text-slate-500">Pagados / Becados</div>
                    <div className="mt-0.5 font-mono text-base font-semibold text-[#0F294A] tabular-nums">
                      {nextEncuentroStats.pagados}
                    </div>
                  </div>
                  <div className="px-3">
                    <div className="text-xs text-slate-500">Equipo asignado</div>
                    <div className="mt-0.5 font-mono text-base font-semibold text-[#0F294A] tabular-nums">
                      {nextEncuentroStats.equipo} dirigentes
                    </div>
                  </div>
                  <div className="pl-3">
                    <div className="text-xs text-slate-500">Cuota oficial</div>
                    <div className="mt-0.5 font-mono text-base font-semibold text-[#0F294A] tabular-nums">
                      {formatCurrency(nextEncuentro.cuota_viviente)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => onNavigate('encuentros', { encuentroId: nextEncuentro.id })}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#183B66] whitespace-nowrap cursor-pointer"
                >
                  Gestionar encuentro
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('archivos', { folderId: nextEncuentro.drive_folder_id })
                  }
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                >
                  <FolderOpen className="h-4 w-4 text-[#0F294A]" />
                  Carpeta en Drive
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Right Column: Accesos Rápidos + Reuniones Recientes */}
        <div className="flex flex-col justify-between gap-6 lg:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-semibold text-[#0F294A]">Accesos rápidos</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Operaciones frecuentes disponibles para tu vocalía.
            </p>
            <div className="mt-4 divide-y divide-slate-100">
              <button
                type="button"
                onClick={() => onNavigate('asistencia')}
                className="flex w-full items-center justify-between py-3 text-left transition-colors hover:text-[#0F294A] cursor-pointer"
              >
                <div>
                  <div className="text-sm font-medium text-slate-900">Pase de lista semanal</div>
                  <div className="text-xs text-slate-500">
                    Registrar asistencia de Formación, Planeación o Convivencia
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('miembros')}
                className="flex w-full items-center justify-between py-3 text-left transition-colors hover:text-[#0F294A] cursor-pointer"
              >
                <div>
                  <div className="text-sm font-medium text-slate-900">Padrón de dirigentes</div>
                  <div className="text-xs text-slate-500">
                    Consultar vocalías, comité e historial de servicios
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
              </button>

              {permissions.canViewFinanzas && (
                <button
                  type="button"
                  onClick={() => onNavigate('finanzas')}
                  className="flex w-full items-center justify-between py-3 text-left transition-colors hover:text-[#0F294A] cursor-pointer"
                >
                  <div>
                    <div className="text-sm font-medium text-slate-900">
                      {permissions.canManageFinanzas
                        ? 'Registrar ingreso o egreso'
                        : 'Consultar reporte financiero'}
                    </div>
                    <div className="text-xs text-slate-500">
                      Caja general del Centro Guía y balances por encuentro
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  onNavigate('archivos', {
                    folderId:
                      currentVocalia.rol_permiso === 'AREA' && currentVocalia.drive_folder_id
                        ? currentVocalia.drive_folder_id
                        : undefined,
                  })
                }
                className="flex w-full items-center justify-between py-3 text-left transition-colors hover:text-[#0F294A] cursor-pointer"
              >
                <div>
                  <div className="text-sm font-medium text-slate-900">
                    {currentVocalia.rol_permiso === 'AREA'
                      ? `Carpeta de ${currentVocalia.nombre}`
                      : 'Explorador de Google Drive'}
                  </div>
                  <div className="text-xs text-slate-500">
                    Consultar documentos, comprobantes y material del movimiento
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#0F294A]">Reuniones recientes</h2>
              <button
                type="button"
                onClick={() => onNavigate('asistencia')}
                className="text-xs font-medium text-[#0F294A] hover:underline cursor-pointer"
              >
                Ver todas
              </button>
            </div>
            <div className="mt-3 divide-y divide-slate-100">
              {recentReuniones.map((reunion) => {
                const regs = state.asistencias.filter((a) => a.reunion_id === reunion.id);
                const presentes = regs.filter(
                  (a) => a.estado === 'Presente' || a.estado === 'Retardo'
                ).length;
                return (
                  <div
                    key={reunion.id}
                    className="flex items-center justify-between gap-3 py-2.5 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium text-slate-900">{reunion.titulo}</div>
                      <div className="text-xs text-slate-500">
                        {reunion.tipo} · {formatDateShort(reunion.fecha)} · {reunion.hora_inicio}
                      </div>
                    </div>
                    <div className="shrink-0 font-mono text-xs text-slate-600 tabular-nums">
                      {presentes}/{regs.length} asist.
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Data Table: Recent Financial Activity (if permitted) */}
      {permissions.canViewFinanzas && (
        <section className="rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-[#0F294A]">
                Últimos movimientos financieros
              </h2>
              <p className="text-xs text-slate-500">
                Registros vigentes en Caja General y Encuentros
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('finanzas')}
              className="text-xs font-medium text-[#0F294A] hover:underline whitespace-nowrap cursor-pointer"
            >
              Ir a Finanzas
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-medium text-slate-500">
                  <th className="px-5 py-3">Fecha</th>
                  <th className="px-5 py-3">Concepto</th>
                  <th className="px-5 py-3">Alcance</th>
                  <th className="px-5 py-3">Método</th>
                  <th className="px-5 py-3 text-right">Monto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentMovements.map((mov) => {
                  const enc = mov.encuentro_id
                    ? state.encuentros.find((e) => e.id === mov.encuentro_id)
                    : null;
                  return (
                    <tr key={mov.id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-5 py-3 font-mono text-xs text-slate-600 tabular-nums">
                        {formatDateShort(mov.fecha_movimiento)}
                      </td>
                      <td className="px-5 py-3">
                        <div className="font-medium text-slate-900">{mov.concepto}</div>
                        <div className="text-xs text-slate-500">{mov.categoria}</div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-600">
                        {enc ? enc.nombre : 'Caja General'}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-600">
                        {mov.metodo_pago}
                      </td>
                      <td
                        className={`whitespace-nowrap px-5 py-3 text-right font-mono text-sm font-medium tabular-nums ${
                          mov.tipo === 'Ingreso' ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {mov.tipo === 'Ingreso' ? '+' : '-'}
                        {formatCurrency(mov.monto)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
