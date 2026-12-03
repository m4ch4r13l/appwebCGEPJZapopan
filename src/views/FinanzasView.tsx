import React, { useMemo, useState } from 'react';
import { Ban, Eye, Lock, Plus, Search, Upload, X } from 'lucide-react';
import { FilePreviewModal } from '../components/FilePreviewModal';
import { useApp } from '../context/AppContext';
import { formatCurrency, formatDateShort } from '../lib/format';
import type {
  AlcanceFinanciero,
  ArchivoDrive,
  MetodoPago,
  TipoMovimiento,
} from '../types';

const CATEGORIAS_SUGERIDAS = [
  'Cuotas Vivientes',
  'Donativos',
  'Kermés y Actividades',
  'Casa de Retiro',
  'Alimentos y Cocina',
  'Papelería y Material',
  'Transporte',
  'Liturgia y Capilla',
  'Otros',
];

export const FinanzasView: React.FC = () => {
  const { state, permissions, addMovimiento, anularMovimiento } = useApp();

  const [scopeFilter, setScopeFilter] = useState<string>('todos');
  const [tipoFilter, setTipoFilter] = useState<'Todos' | TipoMovimiento>('Todos');
  const [search, setSearch] = useState('');
  const [showAnulados, setShowAnulados] = useState(false);

  const [showNewModal, setShowNewModal] = useState(false);
  const [anularId, setAnularId] = useState<number | null>(null);
  const [anularMotivo, setAnularMotivo] = useState('');
  const [previewFile, setPreviewFile] = useState<ArchivoDrive | null>(null);

  const [form, setForm] = useState({
    tipo: 'Egreso' as TipoMovimiento,
    alcance: 'Caja General' as AlcanceFinanciero,
    encuentro_id: state.encuentros[0]?.id ?? 1,
    categoria: 'Alimentos y Cocina',
    concepto: '',
    monto: '',
    metodo_pago: 'Transferencia' as MetodoPago,
    fecha_movimiento: '2026-12-02',
    notas: '',
  });
  const [attachedFile, setAttachedFile] = useState<File | null>(null);

  const filteredMovimientos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.movimientos
      .filter((m) => {
        if (!showAnulados && m.anulado) return false;
        if (tipoFilter !== 'Todos' && m.tipo !== tipoFilter) return false;
        if (scopeFilter === 'caja' && m.alcance !== 'Caja General') return false;
        if (scopeFilter.startsWith('enc:')) {
          const encId = Number(scopeFilter.replace('enc:', ''));
          if (m.encuentro_id !== encId) return false;
        }
        if (!q) return true;
        return (
          m.concepto.toLowerCase().includes(q) ||
          m.categoria.toLowerCase().includes(q) ||
          (m.notas ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.fecha_movimiento.localeCompare(a.fecha_movimiento));
  }, [state.movimientos, scopeFilter, tipoFilter, search, showAnulados]);

  const totals = useMemo(() => {
    const vigentes = filteredMovimientos.filter((m) => !m.anulado);
    const ingresos = vigentes
      .filter((m) => m.tipo === 'Ingreso')
      .reduce((acc, m) => acc + m.monto, 0);
    const egresos = vigentes
      .filter((m) => m.tipo === 'Egreso')
      .reduce((acc, m) => acc + m.monto, 0);
    return { ingresos, egresos, balance: ingresos - egresos };
  }, [filteredMovimientos]);

  if (!permissions.canViewFinanzas) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
        <Lock className="mx-auto h-8 w-8 text-slate-400" />
        <h1 className="mt-3 text-lg font-semibold text-[#0F294A]">
          Acceso restringido a tesorería
        </h1>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
          El módulo de Finanzas está habilitado para <strong>Coordinación</strong> y{' '}
          <strong>Administración</strong> (gestión completa), así como para{' '}
          <strong>UCL (Secretaría)</strong> (solo lectura). Usa &ldquo;Cambiar usuario / Salir&rdquo;
          en la barra lateral para ingresar con una de esas vocalías.
        </p>
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(form.monto);
    if (!form.concepto.trim() || !numericAmount || numericAmount <= 0) return;

    addMovimiento(
      {
        tipo: form.tipo,
        alcance: form.alcance,
        encuentro_id: form.alcance === 'Encuentro' ? Number(form.encuentro_id) : null,
        categoria: form.categoria,
        concepto: form.concepto.trim(),
        monto: numericAmount,
        metodo_pago: form.metodo_pago,
        fecha_movimiento: form.fecha_movimiento,
        notas: form.notas.trim() || undefined,
      },
      attachedFile
    );

    setForm({
      tipo: 'Egreso',
      alcance: 'Caja General',
      encuentro_id: state.encuentros[0]?.id ?? 1,
      categoria: 'Alimentos y Cocina',
      concepto: '',
      monto: '',
      metodo_pago: 'Transferencia',
      fecha_movimiento: '2026-12-02',
      notas: '',
    });
    setAttachedFile(null);
    setShowNewModal(false);
  };

  const handleConfirmAnular = (e: React.FormEvent) => {
    e.preventDefault();
    if (!anularId || !anularMotivo.trim()) return;
    anularMovimiento(anularId, anularMotivo.trim());
    setAnularId(null);
    setAnularMotivo('');
  };

  const openReceipt = (driveFileId?: string | null) => {
    if (!driveFileId) return;
    const found = state.archivos.find((a) => a.drive_file_id === driveFileId);
    if (found) setPreviewFile(found);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0F294A]">Finanzas</h1>
          <p className="mt-1 text-sm text-slate-600">
            Control de ingresos, egresos y comprobantes de Caja General y Encuentros.
            {!permissions.canManageFinanzas && ' · Modo solo lectura'}
          </p>
        </div>

        {permissions.canManageFinanzas && (
          <button
            type="button"
            onClick={() => setShowNewModal(true)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#183B66] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Registrar movimiento
          </button>
        )}
      </div>

      {/* 3-Column Financial Totals */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Total ingresos (filtro actual)</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
            +{formatCurrency(totals.ingresos)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Total egresos (filtro actual)</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-rose-700 tabular-nums">
            -{formatCurrency(totals.egresos)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Balance neto</div>
          <div
            className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${
              totals.balance >= 0 ? 'text-[#0F294A]' : 'text-rose-700'
            }`}
          >
            {formatCurrency(totals.balance)}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por concepto o categoría..."
            className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] py-2 pl-9 pr-3 text-sm focus:border-[#0F294A] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={scopeFilter}
            onChange={(e) => setScopeFilter(e.target.value)}
            aria-label="Filtrar por alcance"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#0F294A] focus:outline-none cursor-pointer"
          >
            <option value="todos">Caja General + Todos los Encuentros</option>
            <option value="caja">Solo Caja General</option>
            {state.encuentros.map((enc) => (
              <option key={enc.id} value={`enc:${enc.id}`}>
                {enc.nombre}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-lg bg-slate-100 p-1">
            {(['Todos', 'Ingreso', 'Egreso'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTipoFilter(t)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  tipoFilter === t
                    ? 'bg-white text-[#0F294A] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t === 'Todos' ? 'Todos' : t === 'Ingreso' ? 'Ingresos' : 'Egresos'}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={showAnulados}
              onChange={(e) => setShowAnulados(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 text-[#0F294A]"
            />
            Ver anulados
          </label>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {filteredMovimientos.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-900">
              No hay movimientos que coincidan con el filtro
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-medium text-slate-500">
                  <th className="px-5 py-3">Fecha</th>
                  <th className="px-5 py-3">Concepto y categoría</th>
                  <th className="px-5 py-3">Alcance</th>
                  <th className="px-5 py-3">Comprobante</th>
                  <th className="px-5 py-3 text-right">Monto</th>
                  {permissions.canManageFinanzas && <th className="px-5 py-3 text-right">Acción</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMovimientos.map((mov) => {
                  const enc = mov.encuentro_id
                    ? state.encuentros.find((e) => e.id === mov.encuentro_id)
                    : null;
                  return (
                    <tr
                      key={mov.id}
                      className={`hover:bg-slate-50/70 ${mov.anulado ? 'opacity-55' : ''}`}
                    >
                      <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-slate-600 tabular-nums">
                        {formatDateShort(mov.fecha_movimiento)}
                      </td>
                      <td className="px-5 py-3.5">
                        <div
                          className={`font-medium text-slate-900 ${mov.anulado ? 'line-through' : ''}`}
                        >
                          {mov.concepto}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500">
                          {mov.categoria} · {mov.metodo_pago}
                          {mov.anulado && mov.motivo_anulacion && (
                            <span className="text-rose-700">
                              {' '}
                              · Anulado: {mov.motivo_anulacion}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-600">
                        {enc ? enc.nombre : 'Caja General'}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-xs">
                        {mov.comprobante_drive_file_id ? (
                          <button
                            type="button"
                            onClick={() => openReceipt(mov.comprobante_drive_file_id)}
                            className="inline-flex items-center gap-1 font-medium text-[#0F294A] hover:underline cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            {mov.comprobante_nombre ?? 'Ver ticket'}
                          </button>
                        ) : (
                          <span className="text-slate-400">Sin adjunto</span>
                        )}
                      </td>
                      <td
                        className={`whitespace-nowrap px-5 py-3.5 text-right font-mono text-sm font-semibold tabular-nums ${
                          mov.anulado
                            ? 'text-slate-400 line-through'
                            : mov.tipo === 'Ingreso'
                              ? 'text-emerald-700'
                              : 'text-rose-700'
                        }`}
                      >
                        {mov.tipo === 'Ingreso' ? '+' : '-'}
                        {formatCurrency(mov.monto)}
                      </td>
                      {permissions.canManageFinanzas && (
                        <td className="whitespace-nowrap px-5 py-3.5 text-right text-xs">
                          {!mov.anulado ? (
                            <button
                              type="button"
                              onClick={() => setAnularId(mov.id)}
                              className="inline-flex items-center gap-1 text-slate-500 hover:text-rose-700 cursor-pointer"
                            >
                              <Ban className="h-3.5 w-3.5" />
                              Anular
                            </button>
                          ) : (
                            <span className="text-slate-400">Anulado</span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Nuevo Movimiento */}
      {showNewModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          onClick={() => setShowNewModal(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-base font-semibold text-[#0F294A]">
                Registrar movimiento financiero
              </h2>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {(['Ingreso', 'Egreso'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setForm({ ...form, tipo: t })}
                    className={`rounded-lg border py-2 text-sm font-medium transition-colors cursor-pointer ${
                      form.tipo === t
                        ? t === 'Ingreso'
                          ? 'border-emerald-700 bg-emerald-50 text-emerald-800'
                          : 'border-rose-700 bg-rose-50 text-rose-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Alcance</label>
                  <select
                    value={form.alcance}
                    onChange={(e) =>
                      setForm({ ...form, alcance: e.target.value as AlcanceFinanciero })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                  >
                    <option value="Caja General">Caja General del Centro Guía</option>
                    <option value="Encuentro">Etiquetado a un Encuentro</option>
                  </select>
                </div>

                {form.alcance === 'Encuentro' ? (
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Encuentro</label>
                    <select
                      value={form.encuentro_id}
                      onChange={(e) =>
                        setForm({ ...form, encuentro_id: Number(e.target.value) })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                    >
                      {state.encuentros.map((enc) => (
                        <option key={enc.id} value={enc.id}>
                          {enc.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Fecha *</label>
                    <input
                      required
                      type="date"
                      value={form.fecha_movimiento}
                      onChange={(e) => setForm({ ...form, fecha_movimiento: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-[#0F294A] focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Categoría *</label>
                  <select
                    value={form.categoria}
                    onChange={(e) => setForm({ ...form, categoria: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                  >
                    {CATEGORIAS_SUGERIDAS.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Monto (MXN) *</label>
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="0.00"
                    value={form.monto}
                    onChange={(e) => setForm({ ...form, monto: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-[#0F294A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Concepto *</label>
                <input
                  required
                  type="text"
                  placeholder="Ej. Compra de café, pan y desechables para cocina"
                  value={form.concepto}
                  onChange={(e) => setForm({ ...form, concepto: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Método de pago</label>
                  <select
                    value={form.metodo_pago}
                    onChange={(e) =>
                      setForm({ ...form, metodo_pago: e.target.value as MetodoPago })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                  >
                    <option value="Efectivo">Efectivo</option>
                    <option value="Transferencia">Transferencia</option>
                    <option value="Tarjeta">Tarjeta</option>
                    <option value="Otro">Otro</option>
                  </select>
                </div>

                {form.alcance === 'Encuentro' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Fecha *</label>
                    <input
                      required
                      type="date"
                      value={form.fecha_movimiento}
                      onChange={(e) => setForm({ ...form, fecha_movimiento: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-[#0F294A] focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Comprobante / Ticket (Foto o PDF hacia Drive)
                </label>
                <label className="mt-1 flex items-center justify-between gap-3 rounded-lg border border-dashed border-slate-300 bg-[#F8FAFC] px-4 py-3 text-xs text-slate-600 hover:border-[#0F294A] cursor-pointer">
                  <span className="truncate">
                    {attachedFile
                      ? attachedFile.name
                      : 'Seleccionar imagen o PDF del comprobante...'}
                  </span>
                  <Upload className="h-4 w-4 shrink-0 text-[#0F294A]" />
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    className="hidden"
                    onChange={(e) => setAttachedFile(e.target.files?.[0] ?? null)}
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white hover:bg-[#183B66] cursor-pointer"
                >
                  Guardar movimiento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Anular Movimiento */}
      {anularId !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          onClick={() => setAnularId(null)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-base font-semibold text-[#0F294A]">Anular movimiento</h2>
            <p className="mt-1 text-xs text-slate-600">
              Para conservar la trazabilidad financiera, el movimiento se marcará como anulado en
              lugar de borrarse permanentemente.
            </p>
            <form onSubmit={handleConfirmAnular} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Motivo de anulación *
                </label>
                <input
                  required
                  type="text"
                  placeholder="Ej. Monto duplicado o ticket cancelado"
                  value={anularMotivo}
                  onChange={(e) => setAnularMotivo(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAnularId(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-rose-700 px-4 py-2 text-sm font-medium text-white hover:bg-rose-800 cursor-pointer"
                >
                  Confirmar anulación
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
