import React, { useMemo, useState } from 'react';
import { History, Plus, Search, UserCheck, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { computeMemberAttendance, formatDateShort } from '../lib/format';
import type { CargoVocalia, Miembro } from '../types';

export const MiembrosView: React.FC = () => {
  const { state, permissions, addMiembro, updateMiembro } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todos' | 'activos' | 'inactivos'>('activos');
  const [comiteFilter, setComiteFilter] = useState<'todos' | 'comite' | 'cuentas'>('todos');
  const [vocaliaFilter, setVocaliaFilter] = useState<string>('todas');

  const [selectedMiembro, setSelectedMiembro] = useState<Miembro | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const defaultBaseVocaliaId =
    state.vocalias.find((v) => v.rol_permiso === 'BASE')?.id ?? state.vocalias[0]?.id ?? 1;

  const [form, setForm] = useState({
    nombre: '',
    apellidos: '',
    apodo: '',
    email: '',
    telefono: '',
    vocalia_id: defaultBaseVocaliaId,
    cargo_vocalia: 'Ninguno' as CargoVocalia,
    es_comite: false,
    activo: true,
    encuentro_origen: 'Encuentro #44',
    fecha_ingreso: '2026-12-02',
    notas: '',
  });

  const filteredMiembros = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.miembros.filter((m) => {
      if (statusFilter === 'activos' && !m.activo) return false;
      if (statusFilter === 'inactivos' && m.activo) return false;
      if (comiteFilter === 'comite' && !m.es_comite) return false;
      if (
        comiteFilter === 'cuentas' &&
        !(m.activo && (m.cargo_vocalia === 'Encargado' || m.cargo_vocalia === 'Sub-encargado'))
      ) {
        return false;
      }
      if (vocaliaFilter !== 'todas' && m.vocalia_id !== Number(vocaliaFilter)) return false;
      if (!q) return true;
      return (
        `${m.nombre} ${m.apellidos}`.toLowerCase().includes(q) ||
        (m.apodo ?? '').toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.telefono.toLowerCase().includes(q)
      );
    });
  }, [state.miembros, search, statusFilter, comiteFilter, vocaliaFilter]);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nombre.trim() || !form.apellidos.trim() || !form.email.trim()) return;
    const result = addMiembro({
      nombre: form.nombre.trim(),
      apellidos: form.apellidos.trim(),
      apodo: form.apodo.trim() || undefined,
      email: form.email.trim().toLowerCase(),
      telefono: form.telefono.trim() || 'Por registrar',
      vocalia_id: Number(form.vocalia_id),
      cargo_vocalia: form.cargo_vocalia,
      es_comite: form.es_comite || form.cargo_vocalia !== 'Ninguno',
      activo: form.activo,
      fecha_ingreso: form.fecha_ingreso,
      encuentro_origen: form.encuentro_origen.trim() || 'Encuentro #44',
      notas: form.notas.trim() || undefined,
    });
    if (!result.ok) return;

    setForm({
      nombre: '',
      apellidos: '',
      apodo: '',
      email: '',
      telefono: '',
      vocalia_id: defaultBaseVocaliaId,
      cargo_vocalia: 'Ninguno',
      es_comite: false,
      activo: true,
      encuentro_origen: 'Encuentro #44',
      fecha_ingreso: '2026-12-02',
      notas: '',
    });
    setShowCreateModal(false);
  };

  const getVocalia = (id: number) => state.vocalias.find((v) => v.id === id);

  const getServiceHistory = (miembroId: number) =>
    state.equipoServicio
      .filter((eq) => eq.miembro_id === miembroId)
      .map((eq) => ({
        ...eq,
        encuentro: state.encuentros.find((e) => e.id === eq.encuentro_id),
        puesto: state.puestosServicio.find((p) => p.id === eq.puesto_servicio_id),
      }))
      .sort((a, b) =>
        (b.encuentro?.fecha_inicio ?? '').localeCompare(a.encuentro?.fecha_inicio ?? '')
      );

  const activosCount = state.miembros.filter((m) => m.activo).length;
  const cuentasCount = state.miembros.filter(
    (m) => m.activo && (m.cargo_vocalia === 'Encargado' || m.cargo_vocalia === 'Sub-encargado')
  ).length;

  const selectedFormVocalia = getVocalia(Number(form.vocalia_id));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0F294A]">
            Padrón de miembros
          </h1>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">
            {activosCount} dirigentes activos · {cuentasCount} cuentas de vocalía (máx. 2 por
            vocalía: Encargado y Sub-encargado)
            {!permissions.canManageMiembros && ' · Modo solo lectura'}
          </p>
        </div>

        {permissions.canManageMiembros && (
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#183B66] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Nuevo dirigente
          </button>
        )}
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre, apodo, correo o teléfono..."
            className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F294A] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-slate-100 p-1">
            {(['activos', 'inactivos', 'todos'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === st
                    ? 'bg-white text-[#0F294A] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st === 'activos' ? 'Activos' : st === 'inactivos' ? 'Inactivos' : 'Todos'}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setComiteFilter('todos')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                comiteFilter === 'todos'
                  ? 'bg-white text-[#0F294A] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Todos
            </button>
            <button
              type="button"
              onClick={() => setComiteFilter('cuentas')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                comiteFilter === 'cuentas'
                  ? 'bg-white text-[#0F294A] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Con cuenta
            </button>
            <button
              type="button"
              onClick={() => setComiteFilter('comite')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                comiteFilter === 'comite'
                  ? 'bg-white text-[#0F294A] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Comité
            </button>
          </div>

          <select
            value={vocaliaFilter}
            onChange={(e) => setVocaliaFilter(e.target.value)}
            aria-label="Filtrar por vocalía"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#0F294A] focus:outline-none cursor-pointer"
          >
            <option value="todas">Todas las vocalías</option>
            {state.vocalias.map((voc) => (
              <option key={voc.id} value={voc.id}>
                {voc.nombre}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Members Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {filteredMiembros.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-900">
              No se encontraron dirigentes con estos filtros
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Ajusta el texto de búsqueda o cambia los filtros de estado y vocalía.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-medium text-slate-500">
                  <th className="px-5 py-3">Dirigente</th>
                  <th className="px-5 py-3">Vocalía CG</th>
                  <th className="px-5 py-3">Cargo / Cuenta</th>
                  <th className="px-5 py-3">Comité</th>
                  <th className="px-5 py-3">Estado</th>
                  <th className="px-5 py-3 text-right">Asistencia</th>
                  <th className="px-5 py-3 text-right">Servicios</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMiembros.map((miembro) => {
                  const stats = computeMemberAttendance(miembro.id, state.asistencias);
                  const serviciosCount = state.equipoServicio.filter(
                    (eq) => eq.miembro_id === miembro.id
                  ).length;
                  const vocalia = getVocalia(miembro.vocalia_id);
                  const isBase = vocalia?.rol_permiso === 'BASE';

                  return (
                    <tr key={miembro.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-slate-900">
                          {miembro.nombre} {miembro.apellidos}
                          {miembro.apodo && (
                            <span className="ml-1.5 font-normal text-slate-500">
                              ({miembro.apodo})
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500">
                          {miembro.email} · <span className="font-mono">{miembro.telefono}</span>
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        {permissions.canManageMiembros ? (
                          <select
                            value={miembro.vocalia_id}
                            onChange={(e) => {
                              const newVocId = Number(e.target.value);
                              const newVoc = getVocalia(newVocId);
                              updateMiembro(miembro.id, {
                                vocalia_id: newVocId,
                                cargo_vocalia:
                                  newVoc?.rol_permiso === 'BASE'
                                    ? 'Ninguno'
                                    : miembro.cargo_vocalia,
                              });
                            }}
                            aria-label={`Vocalía de ${miembro.nombre}`}
                            className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-[#0F294A] focus:outline-none cursor-pointer"
                          >
                            {state.vocalias.map((voc) => (
                              <option key={voc.id} value={voc.id}>
                                {voc.nombre}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="text-xs font-medium text-slate-800">
                            {vocalia?.nombre ?? 'Sin asignar'}
                          </span>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-5 py-3.5">
                        {permissions.canManageMiembros && !isBase ? (
                          <select
                            value={miembro.cargo_vocalia}
                            onChange={(e) =>
                              updateMiembro(miembro.id, {
                                cargo_vocalia: e.target.value as CargoVocalia,
                              })
                            }
                            aria-label={`Cargo en vocalía de ${miembro.nombre}`}
                            className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-[#0F294A] focus:outline-none cursor-pointer"
                          >
                            <option value="Encargado">Encargado (con cuenta)</option>
                            <option value="Sub-encargado">Sub-encargado (con cuenta)</option>
                            <option value="Ninguno">Sin cuenta</option>
                          </select>
                        ) : (
                          <span
                            className={`text-xs font-medium ${
                              miembro.cargo_vocalia === 'Encargado'
                                ? 'text-[#0F294A]'
                                : miembro.cargo_vocalia === 'Sub-encargado'
                                  ? 'text-slate-700'
                                  : 'text-slate-400'
                            }`}
                          >
                            {miembro.cargo_vocalia === 'Ninguno'
                              ? 'Sin cuenta'
                              : `${miembro.cargo_vocalia} · Acceso`}
                          </span>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-5 py-3.5">
                        {permissions.canManageMiembros ? (
                          <button
                            type="button"
                            onClick={() =>
                              updateMiembro(miembro.id, { es_comite: !miembro.es_comite })
                            }
                            className={`text-xs font-medium underline-offset-4 hover:underline cursor-pointer ${
                              miembro.es_comite ? 'text-[#A6861E]' : 'text-slate-500'
                            }`}
                          >
                            {miembro.es_comite ? 'Sí · Comité' : 'No · Base'}
                          </button>
                        ) : (
                          <span
                            className={`text-xs font-medium ${
                              miembro.es_comite ? 'text-[#A6861E]' : 'text-slate-500'
                            }`}
                          >
                            {miembro.es_comite ? 'Comité' : 'Base'}
                          </span>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-5 py-3.5">
                        {permissions.canManageMiembros ? (
                          <button
                            type="button"
                            onClick={() => updateMiembro(miembro.id, { activo: !miembro.activo })}
                            className={`text-xs font-medium underline-offset-4 hover:underline cursor-pointer ${
                              miembro.activo ? 'text-emerald-700' : 'text-slate-400'
                            }`}
                          >
                            {miembro.activo ? 'Activo' : 'Inactivo'}
                          </button>
                        ) : (
                          <span
                            className={`text-xs font-medium ${
                              miembro.activo ? 'text-emerald-700' : 'text-slate-400'
                            }`}
                          >
                            {miembro.activo ? 'Activo' : 'Inactivo'}
                          </span>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-5 py-3.5 text-right font-mono text-xs tabular-nums">
                        <span
                          className={
                            stats.porcentaje >= 80
                              ? 'text-emerald-700 font-medium'
                              : stats.porcentaje >= 60
                                ? 'text-amber-700 font-medium'
                                : 'text-slate-500'
                          }
                        >
                          {stats.total > 0 ? `${stats.porcentaje}%` : '—'}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedMiembro(miembro)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F294A] hover:underline whitespace-nowrap cursor-pointer"
                        >
                          <History className="h-3.5 w-3.5" />
                          Historial ({serviciosCount})
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Member Service History Modal */}
      {selectedMiembro && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          onClick={() => setSelectedMiembro(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-lg font-semibold text-[#0F294A]">
                  {selectedMiembro.nombre} {selectedMiembro.apellidos}
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  {getVocalia(selectedMiembro.vocalia_id)?.nombre} ·{' '}
                  {selectedMiembro.cargo_vocalia === 'Ninguno'
                    ? 'Sin cuenta de acceso'
                    : `${selectedMiembro.cargo_vocalia} (Cuenta activa)`}{' '}
                  · {selectedMiembro.activo ? 'Activo' : 'Inactivo'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMiembro(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-xs text-slate-500">Correo electrónico</div>
                <div className="mt-0.5 font-medium text-slate-900 break-all">
                  {selectedMiembro.email}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Teléfono</div>
                <div className="mt-0.5 font-mono text-slate-900">{selectedMiembro.telefono}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Encuentro de origen</div>
                <div className="mt-0.5 text-slate-900">{selectedMiembro.encuentro_origen}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Fecha de ingreso</div>
                <div className="mt-0.5 font-mono text-slate-900">
                  {formatDateShort(selectedMiembro.fecha_ingreso)}
                </div>
              </div>
            </div>

            {selectedMiembro.notas && (
              <div className="mt-4 border-t border-slate-100 pt-3">
                <div className="text-xs text-slate-500">Notas</div>
                <p className="mt-0.5 text-sm text-slate-700">{selectedMiembro.notas}</p>
              </div>
            )}

            {(() => {
              const st = computeMemberAttendance(selectedMiembro.id, state.asistencias);
              return (
                <div className="mt-5 border-t border-slate-200 pt-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">Asistencia a reuniones</span>
                    <span className="font-mono font-semibold text-[#0F294A] tabular-nums">
                      {st.porcentaje}% ({st.presentes} presentes · {st.retardos} retardos ·{' '}
                      {st.justificados} justif. · {st.faltas} faltas)
                    </span>
                  </div>
                </div>
              );
            })()}

            <div className="mt-5 border-t border-slate-200 pt-4">
              <h3 className="text-sm font-semibold text-[#0F294A]">
                Historial de servicios en Encuentros
              </h3>
              {(() => {
                const history = getServiceHistory(selectedMiembro.id);
                if (history.length === 0) {
                  return (
                    <p className="mt-2 text-xs text-slate-500">
                      Aún no tiene servicios asignados en encuentros registrados.
                    </p>
                  );
                }
                return (
                  <div className="mt-3 divide-y divide-slate-100">
                    {history.map((item) => (
                      <div key={item.id} className="flex items-start justify-between gap-3 py-2.5">
                        <div>
                          <div className="text-sm font-medium text-slate-900">
                            {item.puesto?.nombre ?? 'Servicio'}
                          </div>
                          <div className="text-xs text-slate-500">
                            {item.encuentro?.nombre ?? 'Encuentro'} ·{' '}
                            {item.encuentro ? formatDateShort(item.encuentro.fecha_inicio) : ''}
                          </div>
                          {item.notas && (
                            <div className="mt-0.5 text-xs text-slate-600">{item.notas}</div>
                          )}
                        </div>
                        <span className="shrink-0 text-xs text-slate-500">
                          {item.encuentro?.fase}
                        </span>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Create Member Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-base font-semibold text-[#0F294A]">Registrar dirigente</h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Nombre(s) *</label>
                  <input
                    required
                    type="text"
                    value={form.nombre}
                    onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Apellidos *</label>
                  <input
                    required
                    type="text"
                    value={form.apellidos}
                    onChange={(e) => setForm({ ...form, apellidos: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Correo electrónico *
                  </label>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Teléfono</label>
                  <input
                    type="tel"
                    value={form.telefono}
                    onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                    placeholder="33 0000 0000"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Vocalía del Centro Guía
                  </label>
                  <select
                    value={form.vocalia_id}
                    onChange={(e) => {
                      const nextId = Number(e.target.value);
                      const voc = getVocalia(nextId);
                      setForm({
                        ...form,
                        vocalia_id: nextId,
                        cargo_vocalia: voc?.rol_permiso === 'BASE' ? 'Ninguno' : form.cargo_vocalia,
                      });
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                  >
                    {state.vocalias.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Cargo / Cuenta de acceso
                  </label>
                  <select
                    disabled={selectedFormVocalia?.rol_permiso === 'BASE'}
                    value={form.cargo_vocalia}
                    onChange={(e) =>
                      setForm({ ...form, cargo_vocalia: e.target.value as CargoVocalia })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none disabled:bg-slate-50 disabled:text-slate-400"
                  >
                    <option value="Ninguno">Sin cuenta (solo padrón)</option>
                    <option value="Encargado">Encargado (con cuenta, PIN 1234)</option>
                    <option value="Sub-encargado">Sub-encargado (con cuenta, PIN 1234)</option>
                  </select>
                </div>
              </div>

              <p className="text-xs text-slate-500">
                Solo puede haber 1 Encargado y 1 Sub-encargado con cuenta por cada vocalía. El PIN
                inicial asignado es <span className="font-mono font-medium">1234</span>.
              </p>

              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.es_comite}
                    onChange={(e) => setForm({ ...form, es_comite: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-[#0F294A]"
                  />
                  Pertenece al Comité
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.activo}
                    onChange={(e) => setForm({ ...form, activo: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-[#0F294A]"
                  />
                  Miembro activo
                </label>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Notas</label>
                <textarea
                  rows={2}
                  value={form.notas}
                  onChange={(e) => setForm({ ...form, notas: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white hover:bg-[#183B66] cursor-pointer"
                >
                  <UserCheck className="h-4 w-4" />
                  Guardar dirigente
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
