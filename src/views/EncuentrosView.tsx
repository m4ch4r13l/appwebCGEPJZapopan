import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  FolderOpen,
  Plus,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { FilePreviewModal } from '../components/FilePreviewModal';
import { useApp } from '../context/AppContext';
import { formatCurrency, formatDateShort } from '../lib/format';
import type { ArchivoDrive, EstatusPago, FaseEncuentro, Viviente } from '../types';

interface EncuentrosViewProps {
  initialEncuentroId?: number;
  onOpenDriveFolder: (folderId: string) => void;
}

const FASES: FaseEncuentro[] = ['Planeación', 'En Curso', 'Histórico'];

export const EncuentrosView: React.FC<EncuentrosViewProps> = ({
  initialEncuentroId,
  onOpenDriveFolder,
}) => {
  const {
    state,
    permissions,
    createEncuentro,
    updateEncuentroFase,
    addViviente,
    updateVivientePago,
    attachVivienteComprobante,
    assignEquipoServicio,
    removeEquipoServicio,
  } = useApp();

  const [faseFilter, setFaseFilter] = useState<'Todas' | FaseEncuentro>('Todas');
  const [selectedId, setSelectedId] = useState<number>(
    initialEncuentroId ?? state.encuentros[0]?.id ?? 1
  );
  const [activeTab, setActiveTab] = useState<'vivientes' | 'equipo'>('vivientes');

  const [showNewEncuentro, setShowNewEncuentro] = useState(false);
  const [showNewViviente, setShowNewViviente] = useState(false);
  const [paymentModalViviente, setPaymentModalViviente] = useState<Viviente | null>(null);
  const [previewFile, setPreviewFile] = useState<ArchivoDrive | null>(null);

  // Forms
  const [encForm, setEncForm] = useState({
    numero_edicion: (state.encuentros[0]?.numero_edicion ?? 45) + 1,
    nombre: '',
    lema: '',
    fecha_inicio: '2027-04-16',
    fecha_fin: '2027-04-18',
    sede: 'Casa de Retiros San José de la Montaña, Zapopan',
    cuota_viviente: 950,
    meta_vivientes: 32,
    notas: '',
  });

  const [vivForm, setVivForm] = useState({
    nombre_completo: '',
    telefono: '',
    email: '',
    parroquia_comunidad: '',
    contacto_emergencia_nombre: '',
    contacto_emergencia_tel: '',
    alergias_medicas: 'Ninguna',
    estatus_pago: 'Pendiente' as EstatusPago,
    monto_pagado: 0,
    notas: '',
  });

  const [equipoForm, setEquipoForm] = useState({
    miembro_id: state.miembros.find((m) => m.activo)?.id ?? 1,
    puesto_servicio_id: state.puestosServicio[0]?.id ?? 1,
    notas: '',
  });

  const [payForm, setPayForm] = useState<{ estatus_pago: EstatusPago; monto_pagado: number }>({
    estatus_pago: 'Pagado',
    monto_pagado: 950,
  });

  useEffect(() => {
    if (initialEncuentroId) setSelectedId(initialEncuentroId);
  }, [initialEncuentroId]);

  const filteredEncuentros = useMemo(() => {
    return state.encuentros.filter((e) => (faseFilter === 'Todas' ? true : e.fase === faseFilter));
  }, [state.encuentros, faseFilter]);

  const selectedEncuentro = useMemo(() => {
    return (
      state.encuentros.find((e) => e.id === selectedId) ??
      filteredEncuentros[0] ??
      state.encuentros[0] ??
      null
    );
  }, [state.encuentros, filteredEncuentros, selectedId]);

  const vivientes = useMemo(() => {
    if (!selectedEncuentro) return [];
    return state.vivientes.filter((v) => v.encuentro_id === selectedEncuentro.id);
  }, [state.vivientes, selectedEncuentro]);

  const equipo = useMemo(() => {
    if (!selectedEncuentro) return [];
    return state.equipoServicio
      .filter((eq) => eq.encuentro_id === selectedEncuentro.id)
      .map((eq) => ({
        ...eq,
        miembro: state.miembros.find((m) => m.id === eq.miembro_id),
        puesto: state.puestosServicio.find((p) => p.id === eq.puesto_servicio_id),
      }))
      .sort((a, b) => (a.puesto?.orden ?? 99) - (b.puesto?.orden ?? 99));
  }, [state.equipoServicio, state.miembros, state.puestosServicio, selectedEncuentro]);

  const handleCreateEncuentro = (e: React.FormEvent) => {
    e.preventDefault();
    if (!encForm.nombre.trim()) return;
    const created = createEncuentro({
      numero_edicion: Number(encForm.numero_edicion),
      nombre: encForm.nombre.trim(),
      lema: encForm.lema.trim() || 'Rema mar adentro',
      fecha_inicio: encForm.fecha_inicio,
      fecha_fin: encForm.fecha_fin,
      sede: encForm.sede.trim(),
      fase: 'Planeación',
      cuota_viviente: Number(encForm.cuota_viviente),
      meta_vivientes: Number(encForm.meta_vivientes),
      notas: encForm.notas.trim() || undefined,
    });
    setSelectedId(created.id);
    setFaseFilter('Todas');
    setShowNewEncuentro(false);
    setEncForm((prev) => ({
      ...prev,
      numero_edicion: prev.numero_edicion + 1,
      nombre: '',
      lema: '',
      notas: '',
    }));
  };

  const handleCreateViviente = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEncuentro || !vivForm.nombre_completo.trim()) return;
    addViviente({
      encuentro_id: selectedEncuentro.id,
      nombre_completo: vivForm.nombre_completo.trim(),
      telefono: vivForm.telefono.trim(),
      email: vivForm.email.trim() || undefined,
      parroquia_comunidad: vivForm.parroquia_comunidad.trim() || undefined,
      contacto_emergencia_nombre: vivForm.contacto_emergencia_nombre.trim(),
      contacto_emergencia_tel: vivForm.contacto_emergencia_tel.trim(),
      alergias_medicas: vivForm.alergias_medicas.trim() || 'Ninguna',
      estatus_pago: vivForm.estatus_pago,
      monto_pagado: Number(vivForm.monto_pagado),
      comprobante_drive_file_id: null,
      asistio: true,
      notas: vivForm.notas.trim() || undefined,
    });
    setVivForm({
      nombre_completo: '',
      telefono: '',
      email: '',
      parroquia_comunidad: '',
      contacto_emergencia_nombre: '',
      contacto_emergencia_tel: '',
      alergias_medicas: 'Ninguna',
      estatus_pago: 'Pendiente',
      monto_pagado: 0,
      notas: '',
    });
    setShowNewViviente(false);
  };

  const handleAssignEquipo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEncuentro) return;
    assignEquipoServicio(
      selectedEncuentro.id,
      Number(equipoForm.miembro_id),
      Number(equipoForm.puesto_servicio_id),
      equipoForm.notas.trim() || undefined
    );
    setEquipoForm((prev) => ({ ...prev, notas: '' }));
  };

  const openPaymentModal = (v: Viviente) => {
    setPaymentModalViviente(v);
    setPayForm({
      estatus_pago: v.estatus_pago === 'Pendiente' ? 'Pagado' : v.estatus_pago,
      monto_pagado:
        v.monto_pagado > 0 ? v.monto_pagado : (selectedEncuentro?.cuota_viviente ?? 950),
    });
  };

  const handleValidatePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalViviente) return;
    updateVivientePago(
      paymentModalViviente.id,
      payForm.estatus_pago,
      payForm.estatus_pago === 'Becado' ? 0 : Number(payForm.monto_pagado),
      true
    );
    setPaymentModalViviente(null);
  };

  const getValidatorName = (id?: number | null) => {
    if (!id) return null;
    const m = state.miembros.find((mb) => mb.id === id);
    return m ? `${m.nombre} ${m.apellidos.split(' ')[0]}` : null;
  };

  const getVocaliaName = (id?: number) =>
    state.vocalias.find((v) => v.id === id)?.nombre ?? 'Dirigente';

  const openComprobante = (driveFileId?: string | null) => {
    if (!driveFileId) return;
    const file = state.archivos.find((a) => a.drive_file_id === driveFileId);
    if (file) setPreviewFile(file);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0F294A]">Encuentros</h1>
          <p className="mt-1 text-sm text-slate-600">
            Seguimiento por fases (Planeación, En Curso, Histórico), vivientes y equipo de servicio.
          </p>
        </div>

        {permissions.canManageEncuentros && (
          <button
            type="button"
            onClick={() => setShowNewEncuentro(true)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#183B66] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Nuevo encuentro
          </button>
        )}
      </div>

      {/* Phase Filter + Selector Strip */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-lg bg-slate-100 p-1">
            {(['Todas', ...FASES] as const).map((fase) => (
              <button
                key={fase}
                type="button"
                onClick={() => setFaseFilter(fase)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  faseFilter === fase
                    ? 'bg-white text-[#0F294A] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {fase}
              </button>
            ))}
          </div>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {filteredEncuentros.length} encuentro(s)
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {filteredEncuentros.map((enc) => {
            const isSelected = selectedEncuentro?.id === enc.id;
            const vivCount = state.vivientes.filter((v) => v.encuentro_id === enc.id).length;
            return (
              <button
                key={enc.id}
                type="button"
                onClick={() => setSelectedId(enc.id)}
                className={`rounded-lg border p-4 text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[#0F294A] bg-[#0F294A]/[0.03]'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`font-medium ${
                      enc.fase === 'Planeación'
                        ? 'text-amber-700'
                        : enc.fase === 'En Curso'
                          ? 'text-emerald-700'
                          : 'text-slate-500'
                    }`}
                  >
                    {enc.fase}
                  </span>
                  <span className="font-mono text-slate-500 tabular-nums">
                    {formatDateShort(enc.fecha_inicio)}
                  </span>
                </div>
                <div className="mt-1 font-display text-sm font-semibold text-[#0F294A]">
                  {enc.nombre}
                </div>
                <div className="mt-0.5 truncate text-xs text-slate-500">“{enc.lema}”</div>
                <div className="mt-2 text-xs text-slate-600 font-mono tabular-nums">
                  {vivCount}/{enc.meta_vivientes} vivientes · {formatCurrency(enc.cuota_viviente)}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Encuentro Workspace */}
      {selectedEncuentro && (
        <div className="rounded-xl border border-slate-200 bg-white">
          {/* Encuentro Header */}
          <div className="flex flex-col gap-4 border-b border-slate-200 p-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-mono font-medium text-[#0F294A]">
                  Edición #{selectedEncuentro.numero_edicion}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {formatDateShort(selectedEncuentro.fecha_inicio)} al{' '}
                  {formatDateShort(selectedEncuentro.fecha_fin)}
                </span>
                <span aria-hidden="true">·</span>
                <span>{selectedEncuentro.sede}</span>
              </div>
              <h2 className="mt-1 text-xl font-semibold text-[#0F294A]">
                {selectedEncuentro.nombre}
              </h2>
              <p className="mt-0.5 text-sm text-slate-600">“{selectedEncuentro.lema}”</p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {permissions.canManageEncuentros ? (
                <select
                  value={selectedEncuentro.fase}
                  onChange={(e) =>
                    updateEncuentroFase(selectedEncuentro.id, e.target.value as FaseEncuentro)
                  }
                  aria-label="Cambiar fase del encuentro"
                  className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-[#0F294A] focus:border-[#0F294A] focus:outline-none cursor-pointer"
                >
                  {FASES.map((f) => (
                    <option key={f} value={f}>
                      Fase: {f}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-xs font-medium text-slate-600">
                  Fase: {selectedEncuentro.fase}
                </span>
              )}

              <button
                type="button"
                onClick={() => onOpenDriveFolder(selectedEncuentro.drive_folder_id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
              >
                <FolderOpen className="h-3.5 w-3.5 text-[#0F294A]" />
                Carpeta en Drive
              </button>
            </div>
          </div>

          {/* Sub-navigation Tabs */}
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5">
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => setActiveTab('vivientes')}
                className={`border-b-2 py-3 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'vivientes'
                    ? 'border-[#0F294A] text-[#0F294A]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                Vivientes inscritos ({vivientes.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('equipo')}
                className={`border-b-2 py-3 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'equipo'
                    ? 'border-[#0F294A] text-[#0F294A]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                Equipo de servicio ({equipo.length})
              </button>
            </div>

            {activeTab === 'vivientes' && permissions.canManageVivientes && (
              <button
                type="button"
                onClick={() => setShowNewViviente(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#183B66] whitespace-nowrap cursor-pointer"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Inscribir viviente
              </button>
            )}
          </div>

          {/* Tab 1: Vivientes */}
          {activeTab === 'vivientes' && (
            <div className="overflow-x-auto">
              {vivientes.length === 0 ? (
                <div className="px-6 py-12 text-center">
                  <p className="text-sm font-medium text-slate-900">
                    Aún no hay vivientes registrados en este encuentro
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Registra participantes para llevar control de alergias, contactos de emergencia y pagos.
                  </p>
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-medium text-slate-500">
                      <th className="px-5 py-3">Viviente y contacto</th>
                      <th className="px-5 py-3">Emergencia y alergias</th>
                      <th className="px-5 py-3">Estatus de pago</th>
                      <th className="px-5 py-3">Comprobante</th>
                      <th className="px-5 py-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {vivientes.map((viv) => {
                      const hasAllergy =
                        viv.alergias_medicas &&
                        viv.alergias_medicas.toLowerCase() !== 'ninguna';
                      const validator = getValidatorName(viv.pago_validado_por);

                      return (
                        <tr key={viv.id} className="hover:bg-slate-50/70">
                          <td className="px-5 py-3.5">
                            <div className="font-medium text-slate-900">{viv.nombre_completo}</div>
                            <div className="mt-0.5 text-xs text-slate-500">
                              <span className="font-mono">{viv.telefono}</span>
                              {viv.parroquia_comunidad && ` · ${viv.parroquia_comunidad}`}
                            </div>
                          </td>

                          <td className="px-5 py-3.5 text-xs">
                            <div className="text-slate-700">
                              {viv.contacto_emergencia_nombre} ·{' '}
                              <span className="font-mono">{viv.contacto_emergencia_tel}</span>
                            </div>
                            <div
                              className={`mt-0.5 ${
                                hasAllergy ? 'font-medium text-amber-700' : 'text-slate-500'
                              }`}
                            >
                              Alergias: {viv.alergias_medicas || 'Ninguna'}
                            </div>
                          </td>

                          <td className="whitespace-nowrap px-5 py-3.5 text-xs">
                            <div
                              className={`font-medium ${
                                viv.estatus_pago === 'Pagado' || viv.estatus_pago === 'Becado'
                                  ? 'text-emerald-700'
                                  : viv.estatus_pago === 'Parcial'
                                    ? 'text-amber-700'
                                    : 'text-rose-700'
                              }`}
                            >
                              {viv.estatus_pago} ·{' '}
                              <span className="font-mono tabular-nums">
                                {formatCurrency(viv.monto_pagado)}
                              </span>
                            </div>
                            <div className="mt-0.5 text-slate-500">
                              {validator ? `Validado por ${validator}` : 'Sin validación de tesorería'}
                            </div>
                          </td>

                          <td className="whitespace-nowrap px-5 py-3.5 text-xs">
                            <div className="flex items-center gap-3">
                              {viv.comprobante_drive_file_id ? (
                                <button
                                  type="button"
                                  onClick={() => openComprobante(viv.comprobante_drive_file_id)}
                                  className="inline-flex items-center gap-1 font-medium text-[#0F294A] hover:underline cursor-pointer"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  Ver comprobante
                                </button>
                              ) : (
                                <span className="text-slate-400">Sin archivo</span>
                              )}

                              {(permissions.canManageVivientes || permissions.canValidatePayments) && (
                                <label className="inline-flex items-center gap-1 text-slate-600 hover:text-[#0F294A] cursor-pointer">
                                  <Upload className="h-3.5 w-3.5" />
                                  <span>Subir</span>
                                  <input
                                    type="file"
                                    accept="image/*,application/pdf"
                                    className="hidden"
                                    onChange={(e) => {
                                      const f = e.target.files?.[0];
                                      if (f) attachVivienteComprobante(viv.id, f);
                                      e.target.value = '';
                                    }}
                                  />
                                </label>
                              )}
                            </div>
                          </td>

                          <td className="whitespace-nowrap px-5 py-3.5 text-right text-xs">
                            {permissions.canValidatePayments ? (
                              <button
                                type="button"
                                onClick={() => openPaymentModal(viv)}
                                className="inline-flex items-center gap-1 font-medium text-[#0F294A] hover:underline cursor-pointer"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Validar pago
                              </button>
                            ) : (
                              <span className="text-slate-400">Solo lectura</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* Tab 2: Equipo de Servicio */}
          {activeTab === 'equipo' && (
            <div className="p-5 space-y-6">
              {permissions.canManageEquipo && (
                <form
                  onSubmit={handleAssignEquipo}
                  className="grid grid-cols-1 gap-3 border-b border-slate-200 pb-5 md:grid-cols-12 items-end"
                >
                  <div className="md:col-span-4">
                    <label className="block text-xs font-medium text-slate-700">Dirigente</label>
                    <select
                      value={equipoForm.miembro_id}
                      onChange={(e) =>
                        setEquipoForm({ ...equipoForm, miembro_id: Number(e.target.value) })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                    >
                      {state.miembros
                        .filter((m) => m.activo)
                        .map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.nombre} {m.apellidos} ({getVocaliaName(m.vocalia_id)})
                          </option>
                        ))}
                    </select>
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-xs font-medium text-slate-700">
                      Puesto de servicio
                    </label>
                    <select
                      value={equipoForm.puesto_servicio_id}
                      onChange={(e) =>
                        setEquipoForm({
                          ...equipoForm,
                          puesto_servicio_id: Number(e.target.value),
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                    >
                      {state.puestosServicio
                        .filter((p) => p.activo)
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.nombre}
                          </option>
                        ))}
                    </select>
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-xs font-medium text-slate-700">
                      Nota (opcional)
                    </label>
                    <input
                      type="text"
                      value={equipoForm.notas}
                      onChange={(e) => setEquipoForm({ ...equipoForm, notas: e.target.value })}
                      placeholder="Ej. Responsable de compras"
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <button
                      type="submit"
                      className="w-full rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white hover:bg-[#183B66] whitespace-nowrap cursor-pointer"
                    >
                      Asignar
                    </button>
                  </div>
                </form>
              )}

              {equipo.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  Aún no hay equipo de servicio asignado para este encuentro.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {equipo.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <div className="text-sm font-semibold text-[#0F294A]">
                          {item.puesto?.nombre ?? 'Puesto'}
                        </div>
                        <div className="mt-0.5 text-sm text-slate-800">
                          {item.miembro
                            ? `${item.miembro.nombre} ${item.miembro.apellidos}`
                            : 'Dirigente'}{' '}
                          <span className="text-xs text-slate-500">
                            · Vocalía anual: {getVocaliaName(item.miembro?.vocalia_id)}
                          </span>
                        </div>
                        {item.notas && (
                          <div className="mt-0.5 text-xs text-slate-500">{item.notas}</div>
                        )}
                      </div>

                      {permissions.canManageEquipo && (
                        <button
                          type="button"
                          onClick={() => removeEquipoServicio(item.id)}
                          className="inline-flex items-center gap-1 self-start text-xs font-medium text-rose-700 hover:underline sm:self-center cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Retirar
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Modal: Nuevo Encuentro */}
      {showNewEncuentro && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          onClick={() => setShowNewEncuentro(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-base font-semibold text-[#0F294A]">Crear nuevo encuentro</h2>
              <button
                type="button"
                onClick={() => setShowNewEncuentro(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Al guardar, se creará automáticamente su carpeta en Archivos (Google Drive) con las
              subcarpetas Comprobantes Vivientes y Tickets y Finanzas.
            </p>

            <form onSubmit={handleCreateEncuentro} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Edición # *</label>
                  <input
                    required
                    type="number"
                    value={encForm.numero_edicion}
                    onChange={(e) =>
                      setEncForm({ ...encForm, numero_edicion: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-[#0F294A] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Nombre del Encuentro *
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="Ej. Encuentro #46 Zapopan"
                    value={encForm.nombre}
                    onChange={(e) => setEncForm({ ...encForm, nombre: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Lema</label>
                <input
                  type="text"
                  placeholder="Ej. Navega hacia aguas profundas"
                  value={encForm.lema}
                  onChange={(e) => setEncForm({ ...encForm, lema: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Fecha inicio *</label>
                  <input
                    required
                    type="date"
                    value={encForm.fecha_inicio}
                    onChange={(e) => setEncForm({ ...encForm, fecha_inicio: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-[#0F294A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Fecha fin *</label>
                  <input
                    required
                    type="date"
                    value={encForm.fecha_fin}
                    onChange={(e) => setEncForm({ ...encForm, fecha_fin: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-[#0F294A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Sede *</label>
                <input
                  required
                  type="text"
                  value={encForm.sede}
                  onChange={(e) => setEncForm({ ...encForm, sede: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Cuota viviente (MXN)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={encForm.cuota_viviente}
                    onChange={(e) =>
                      setEncForm({ ...encForm, cuota_viviente: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-[#0F294A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Meta de vivientes
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={encForm.meta_vivientes}
                    onChange={(e) =>
                      setEncForm({ ...encForm, meta_vivientes: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-[#0F294A] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowNewEncuentro(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white hover:bg-[#183B66] cursor-pointer"
                >
                  Crear encuentro y carpeta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Inscribir Viviente */}
      {showNewViviente && selectedEncuentro && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          onClick={() => setShowNewViviente(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-base font-semibold text-[#0F294A]">
                Inscribir viviente · {selectedEncuentro.nombre}
              </h2>
              <button
                type="button"
                onClick={() => setShowNewViviente(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateViviente} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Nombre completo *
                </label>
                <input
                  required
                  type="text"
                  value={vivForm.nombre_completo}
                  onChange={(e) => setVivForm({ ...vivForm, nombre_completo: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Teléfono *</label>
                  <input
                    required
                    type="tel"
                    value={vivForm.telefono}
                    onChange={(e) => setVivForm({ ...vivForm, telefono: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Parroquia / Comunidad
                  </label>
                  <input
                    type="text"
                    value={vivForm.parroquia_comunidad}
                    onChange={(e) =>
                      setVivForm({ ...vivForm, parroquia_comunidad: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Contacto de emergencia *
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="Nombre y parentesco"
                    value={vivForm.contacto_emergencia_nombre}
                    onChange={(e) =>
                      setVivForm({ ...vivForm, contacto_emergencia_nombre: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Teléfono de emergencia *
                  </label>
                  <input
                    required
                    type="tel"
                    value={vivForm.contacto_emergencia_tel}
                    onChange={(e) =>
                      setVivForm({ ...vivForm, contacto_emergencia_tel: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Alergias o indicaciones médicas
                </label>
                <input
                  type="text"
                  value={vivForm.alergias_medicas}
                  onChange={(e) => setVivForm({ ...vivForm, alergias_medicas: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Estatus inicial de pago
                  </label>
                  <select
                    value={vivForm.estatus_pago}
                    onChange={(e) =>
                      setVivForm({ ...vivForm, estatus_pago: e.target.value as EstatusPago })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                  >
                    <option value="Pendiente">Pendiente</option>
                    <option value="Parcial">Parcial</option>
                    <option value="Pagado">Pagado</option>
                    <option value="Becado">Becado</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Monto cubierto (MXN)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={vivForm.monto_pagado}
                    onChange={(e) =>
                      setVivForm({ ...vivForm, monto_pagado: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-[#0F294A] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowNewViviente(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white hover:bg-[#183B66] cursor-pointer"
                >
                  Guardar viviente
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Validar Pago (Finanzas / Coordinación) */}
      {paymentModalViviente && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          onClick={() => setPaymentModalViviente(null)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-base font-semibold text-[#0F294A]">Validar pago de viviente</h2>
              <button
                type="button"
                onClick={() => setPaymentModalViviente(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-sm font-medium text-slate-800">
              {paymentModalViviente.nombre_completo}
            </p>

            <form onSubmit={handleValidatePayment} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">Estatus de pago</label>
                <select
                  value={payForm.estatus_pago}
                  onChange={(e) =>
                    setPayForm({ ...payForm, estatus_pago: e.target.value as EstatusPago })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                >
                  <option value="Pagado">Pagado</option>
                  <option value="Parcial">Parcial</option>
                  <option value="Pendiente">Pendiente</option>
                  <option value="Becado">Becado</option>
                </select>
              </div>

              {payForm.estatus_pago !== 'Becado' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Monto recibido (MXN)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={payForm.monto_pagado}
                    onChange={(e) =>
                      setPayForm({ ...payForm, monto_pagado: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-[#0F294A] focus:outline-none"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setPaymentModalViviente(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white hover:bg-[#183B66] cursor-pointer"
                >
                  Confirmar validación
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <FilePreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />
    </div>
  );
};
