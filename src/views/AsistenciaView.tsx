import React, { useMemo, useState } from 'react';
import { CheckCheck, Plus, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { computeMemberAttendance, formatDateShort } from '../lib/format';
import type { EstadoAsistencia, TipoReunion } from '../types';

const ESTADOS: EstadoAsistencia[] = ['Presente', 'Retardo', 'Justificado', 'Falta'];
const TIPOS_REUNION: TipoReunion[] = ['Formación', 'Planeación', 'Convivencia', 'Comité', 'Otra'];

export const AsistenciaView: React.FC = () => {
  const { state, permissions, createReunion, setAsistencia, markAllPresent } = useApp();

  const [activeTab, setActiveTab] = useState<'pase' | 'porcentajes'>('pase');
  const [selectedReunionId, setSelectedReunionId] = useState<number>(state.reuniones[0]?.id ?? 1);
  const [showNewReunion, setShowNewReunion] = useState(false);

  const [form, setForm] = useState({
    titulo: '',
    tipo: 'Formación' as TipoReunion,
    fecha: '2026-12-08',
    hora_inicio: '19:30',
    lugar: 'Salón Parroquial San José',
    descripcion: '',
    solo_comite: false,
  });

  const sortedReuniones = useMemo(
    () => [...state.reuniones].sort((a, b) => b.fecha.localeCompare(a.fecha)),
    [state.reuniones]
  );

  const selectedReunion = useMemo(
    () =>
      state.reuniones.find((r) => r.id === selectedReunionId) ?? sortedReuniones[0] ?? null,
    [state.reuniones, sortedReuniones, selectedReunionId]
  );

  const eligibleMembers = useMemo(() => {
    if (!selectedReunion) return [];
    return state.miembros.filter(
      (m) => m.activo && (!selectedReunion.solo_comite || m.es_comite)
    );
  }, [state.miembros, selectedReunion]);

  const memberRanking = useMemo(() => {
    return state.miembros
      .filter((m) => m.activo)
      .map((m) => ({
        miembro: m,
        vocalia: state.vocalias.find((v) => v.id === m.vocalia_id)?.nombre ?? '',
        stats: computeMemberAttendance(m.id, state.asistencias),
      }))
      .sort((a, b) => b.stats.porcentaje - a.stats.porcentaje);
  }, [state.miembros, state.vocalias, state.asistencias]);

  const handleCreateReunion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.titulo.trim()) return;
    const created = createReunion({
      titulo: form.titulo.trim(),
      tipo: form.tipo,
      fecha: form.fecha,
      hora_inicio: form.hora_inicio,
      lugar: form.lugar.trim(),
      descripcion: form.descripcion.trim() || undefined,
      solo_comite: form.solo_comite,
    });
    setSelectedReunionId(created.id);
    setActiveTab('pase');
    setShowNewReunion(false);
    setForm({
      titulo: '',
      tipo: 'Formación',
      fecha: '2026-12-08',
      hora_inicio: '19:30',
      lugar: 'Salón Parroquial San José',
      descripcion: '',
      solo_comite: false,
    });
  };

  const getEstado = (reunionId: number, miembroId: number): EstadoAsistencia | null => {
    return (
      state.asistencias.find((a) => a.reunion_id === reunionId && a.miembro_id === miembroId)
        ?.estado ?? null
    );
  };

  const getVocaliaName = (id: number) =>
    state.vocalias.find((v) => v.id === id)?.nombre ?? '';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0F294A]">Asistencia</h1>
          <p className="mt-1 text-sm text-slate-600">
            Pase de lista rápido para reuniones semanales y cálculo automático de porcentaje por
            miembro.
            {!permissions.canManageAsistencia && ' · Modo solo lectura'}
          </p>
        </div>

        {permissions.canManageAsistencia && (
          <button
            type="button"
            onClick={() => setShowNewReunion(true)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#183B66] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Nueva reunión
          </button>
        )}
      </div>

      {/* Mode Tabs */}
      <div className="inline-flex rounded-lg bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => setActiveTab('pase')}
          className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'pase'
              ? 'bg-white text-[#0F294A] shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Pase de lista por reunión
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('porcentajes')}
          className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'porcentajes'
              ? 'bg-white text-[#0F294A] shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Porcentaje de asistencia por miembro
        </button>
      </div>

      {/* Tab 1: Pase de lista */}
      {activeTab === 'pase' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Meetings List */}
          <div className="rounded-xl border border-slate-200 bg-white lg:col-span-4">
            <div className="border-b border-slate-200 px-4 py-3 text-xs font-semibold text-[#0F294A]">
              Reuniones registradas ({sortedReuniones.length})
            </div>
            <div className="divide-y divide-slate-100">
              {sortedReuniones.map((reunion) => {
                const isSelected = selectedReunion?.id === reunion.id;
                const regs = state.asistencias.filter((a) => a.reunion_id === reunion.id);
                const presentes = regs.filter(
                  (a) => a.estado === 'Presente' || a.estado === 'Retardo'
                ).length;

                return (
                  <button
                    key={reunion.id}
                    type="button"
                    onClick={() => setSelectedReunionId(reunion.id)}
                    className={`w-full px-4 py-3.5 text-left transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#0F294A]/[0.05]' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-medium text-[#0F294A]">{reunion.tipo}</span>
                      <span className="font-mono tabular-nums">
                        {formatDateShort(reunion.fecha)}
                      </span>
                    </div>
                    <div className="mt-1 text-sm font-medium text-slate-900">{reunion.titulo}</div>
                    <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                      <span>{reunion.solo_comite ? 'Solo Comité' : 'General'}</span>
                      <span className="font-mono tabular-nums">
                        {presentes}/{regs.length} presentes
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Roll-Call Panel */}
          <div className="rounded-xl border border-slate-200 bg-white lg:col-span-8">
            {selectedReunion ? (
              <>
                <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="text-xs text-slate-500">
                      {selectedReunion.tipo} · {formatDateShort(selectedReunion.fecha)} ·{' '}
                      {selectedReunion.hora_inicio} · {selectedReunion.lugar}
                    </div>
                    <h2 className="mt-0.5 text-lg font-semibold text-[#0F294A]">
                      {selectedReunion.titulo}
                    </h2>
                    {selectedReunion.descripcion && (
                      <p className="mt-1 text-xs text-slate-600">{selectedReunion.descripcion}</p>
                    )}
                  </div>

                  {permissions.canManageAsistencia && (
                    <button
                      type="button"
                      onClick={() =>
                        markAllPresent(
                          selectedReunion.id,
                          eligibleMembers.map((m) => m.id)
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#0F294A] hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <CheckCheck className="h-4 w-4" />
                      Todos presentes
                    </button>
                  )}
                </div>

                <div className="divide-y divide-slate-100">
                  {eligibleMembers.map((miembro) => {
                    const currentEstado = getEstado(selectedReunion.id, miembro.id);
                    return (
                      <div
                        key={miembro.id}
                        className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <div className="font-medium text-sm text-slate-900">
                            {miembro.nombre} {miembro.apellidos}
                          </div>
                          <div className="text-xs text-slate-500">
                            {getVocaliaName(miembro.vocalia_id)}
                            {miembro.es_comite && ' · Comité'}
                          </div>
                        </div>

                        {permissions.canManageAsistencia ? (
                          <div className="inline-flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
                            {ESTADOS.map((estado) => {
                              const active = currentEstado === estado;
                              const activeClasses =
                                estado === 'Presente'
                                  ? 'bg-emerald-700 text-white'
                                  : estado === 'Retardo'
                                    ? 'bg-amber-600 text-white'
                                    : estado === 'Justificado'
                                      ? 'bg-[#0F294A] text-white'
                                      : 'bg-rose-700 text-white';
                              return (
                                <button
                                  key={estado}
                                  type="button"
                                  onClick={() =>
                                    setAsistencia(selectedReunion.id, miembro.id, estado)
                                  }
                                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                                    active
                                      ? activeClasses
                                      : 'text-slate-600 hover:bg-white hover:text-slate-900'
                                  }`}
                                >
                                  {estado}
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <span
                            className={`text-xs font-medium ${
                              currentEstado === 'Presente'
                                ? 'text-emerald-700'
                                : currentEstado === 'Retardo'
                                  ? 'text-amber-700'
                                  : currentEstado === 'Falta'
                                    ? 'text-rose-700'
                                    : 'text-slate-500'
                            }`}
                          >
                            {currentEstado ?? 'Sin registro'}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="p-10 text-center text-sm text-slate-500">
                Selecciona o crea una reunión para pasar lista.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Porcentajes por miembro */}
      {activeTab === 'porcentajes' && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-base font-semibold text-[#0F294A]">
              Cumplimiento de asistencia por dirigente
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Cálculo automático: Presente y Retardo cuentan como asistencia efectiva; los permisos
              Justificados no penalizan el porcentaje.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-medium text-slate-500">
                  <th className="px-5 py-3">Dirigente</th>
                  <th className="px-5 py-3 text-right">Presentes</th>
                  <th className="px-5 py-3 text-right">Retardos</th>
                  <th className="px-5 py-3 text-right">Justif.</th>
                  <th className="px-5 py-3 text-right">Faltas</th>
                  <th className="px-5 py-3 w-48">Porcentaje</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {memberRanking.map(({ miembro, vocalia, stats }) => (
                  <tr key={miembro.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-slate-900">
                        {miembro.nombre} {miembro.apellidos}
                      </div>
                      <div className="text-xs text-slate-500">{vocalia}</div>
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs text-emerald-700 tabular-nums">
                      {stats.presentes}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs text-amber-700 tabular-nums">
                      {stats.retardos}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs text-slate-600 tabular-nums">
                      {stats.justificados}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs text-rose-700 tabular-nums">
                      {stats.faltas}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full ${
                              stats.porcentaje >= 80
                                ? 'bg-emerald-600'
                                : stats.porcentaje >= 60
                                  ? 'bg-amber-500'
                                  : 'bg-rose-600'
                            }`}
                            style={{ width: `${stats.porcentaje}%` }}
                          />
                        </div>
                        <span className="w-12 text-right font-mono text-xs font-semibold text-[#0F294A] tabular-nums">
                          {stats.porcentaje}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Nueva Reunión */}
      {showNewReunion && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          onClick={() => setShowNewReunion(false)}
        >
          <div
            className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-base font-semibold text-[#0F294A]">Crear nueva reunión</h2>
              <button
                type="button"
                onClick={() => setShowNewReunion(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateReunion} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">Título *</label>
                <input
                  required
                  type="text"
                  placeholder="Ej. Formación semanal — Carisma EPJ"
                  value={form.titulo}
                  onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Tipo</label>
                  <select
                    value={form.tipo}
                    onChange={(e) => setForm({ ...form, tipo: e.target.value as TipoReunion })}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                  >
                    {TIPOS_REUNION.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Fecha *</label>
                  <input
                    required
                    type="date"
                    value={form.fecha}
                    onChange={(e) => setForm({ ...form, fecha: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-[#0F294A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Hora</label>
                  <input
                    type="time"
                    value={form.hora_inicio}
                    onChange={(e) => setForm({ ...form, hora_inicio: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-[#0F294A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Lugar</label>
                <input
                  type="text"
                  value={form.lugar}
                  onChange={(e) => setForm({ ...form, lugar: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.solo_comite}
                  onChange={(e) => setForm({ ...form, solo_comite: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-[#0F294A]"
                />
                Reunión exclusiva del Comité
              </label>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowNewReunion(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white hover:bg-[#183B66] cursor-pointer"
                >
                  Crear reunión
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
