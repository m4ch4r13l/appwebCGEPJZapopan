import React, { useState } from 'react';
import { Database, Download, KeyRound, Lock, Plus, RotateCcw } from 'lucide-react';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { useApp } from '../context/AppContext';
import { formatBytes } from '../lib/format';
import type { RolPermiso } from '../types';

export const ConfiguracionView: React.FC = () => {
  const {
    state,
    currentUser,
    currentVocalia,
    permissions,
    updateMemberPin,
    addVocalia,
    addPuestoServicio,
    togglePuestoServicio,
    generateBackup,
    resetDemoData,
  } = useApp();

  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinMsg, setPinMsg] = useState<string | null>(null);

  const [vocNombre, setVocNombre] = useState('');
  const [vocDesc, setVocDesc] = useState('');
  const [vocPermiso, setVocPermiso] = useState<RolPermiso>('AREA');
  const [crearCarpetaArea, setCrearCarpetaArea] = useState(true);

  const [puestoNombre, setPuestoNombre] = useState('');
  const [puestoDesc, setPuestoDesc] = useState('');

  const handleUpdateMyPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(newPin)) {
      setPinMsg('El nuevo PIN debe tener exactamente 4 dígitos numéricos.');
      return;
    }
    if (newPin !== confirmPin) {
      setPinMsg('Los PIN no coinciden.');
      return;
    }
    const res = updateMemberPin(currentUser.id, newPin);
    if (res.ok) {
      setNewPin('');
      setConfirmPin('');
      setPinMsg(null);
    }
  };

  const handleAddVocalia = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vocNombre.trim()) return;
    addVocalia(vocNombre, vocDesc, vocPermiso, crearCarpetaArea);
    setVocNombre('');
    setVocDesc('');
  };

  const handleAddPuesto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!puestoNombre.trim()) return;
    addPuestoServicio(puestoNombre, puestoDesc);
    setPuestoNombre('');
    setPuestoDesc('');
  };

  const handleBackupDownload = (formato: 'JSON' | 'CSV') => {
    const result = generateBackup(formato);
    const blob = new Blob([result.content], { type: result.mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = result.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getMemberName = (id: number) => {
    const m = state.miembros.find((mb) => mb.id === id);
    return m ? `${m.nombre} ${m.apellidos.split(' ')[0]}` : 'Sistema';
  };

  const cgVocalias = state.vocalias.filter((v) => v.rol_permiso !== 'BASE');

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#0F294A]">Configuración</h1>
        <p className="mt-1 text-sm text-slate-600">
          Control de cuentas por vocalía (Encargado y Sub-encargado), cambio de PIN, catálogos y
          respaldos.
        </p>
      </div>

      {/* Personal PIN Management (available to any logged-in Encargado/Sub-encargado) */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-[#0F294A]" />
          <h2 className="text-base font-semibold text-[#0F294A]">Mi PIN de acceso (4 dígitos)</h2>
        </div>
        <p className="mt-0.5 text-xs text-slate-500">
          Sesión actual: {currentUser.nombre} {currentUser.apellidos} · {currentUser.cargo_vocalia}{' '}
          de {currentVocalia.nombre}. El PIN inicial de todas las cuentas es{' '}
          <span className="font-mono font-medium">1234</span>.
        </p>

        <form
          onSubmit={handleUpdateMyPin}
          className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <div>
            <label className="block text-xs font-medium text-slate-700">Nuevo PIN</label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              placeholder="4 dígitos"
              value={newPin}
              onChange={(e) => {
                setPinMsg(null);
                setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4));
              }}
              className="mt-1 w-36 rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tracking-widest focus:border-[#0F294A] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Confirmar PIN</label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              placeholder="4 dígitos"
              value={confirmPin}
              onChange={(e) => {
                setPinMsg(null);
                setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4));
              }}
              className="mt-1 w-36 rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tracking-widest focus:border-[#0F294A] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white hover:bg-[#183B66] whitespace-nowrap cursor-pointer"
          >
            Actualizar PIN
          </button>
        </form>
        {pinMsg && <p className="mt-2 text-xs font-medium text-rose-700">{pinMsg}</p>}
      </section>

      {!permissions.canManageConfiguracion && (
        <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-5">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
          <div>
            <div className="text-sm font-semibold text-[#0F294A]">
              Administración de catálogos exclusiva de Coordinación
            </div>
            <p className="mt-0.5 text-xs text-slate-600">
              Puedes actualizar tu propio PIN y consultar los catálogos institucionales. Para crear
              vocalías, administrar cuentas o generar respaldos, ingresa con una cuenta de{' '}
              <strong>Coordinación</strong>.
            </p>
          </div>
        </div>
      )}

      {/* Control de Titulares por Vocalía (Máx. 2: Encargado y Sub-encargado) */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-[#0F294A]">
          Cuentas activas por vocalía del Centro Guía (Máx. 2 por vocalía)
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Cada vocalía permite únicamente un Encargado y un Sub-encargado con cuenta de acceso. Los
          cambios de titularidad se realizan desde el módulo Miembros.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-medium text-slate-500">
                <th className="px-4 py-2.5">Vocalía CG</th>
                <th className="px-4 py-2.5">Encargado</th>
                <th className="px-4 py-2.5">Sub-encargado</th>
                <th className="px-4 py-2.5 text-right">Cupo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {cgVocalias.map((voc) => {
                const enc = state.miembros.find(
                  (m) => m.activo && m.vocalia_id === voc.id && m.cargo_vocalia === 'Encargado'
                );
                const sub = state.miembros.find(
                  (m) => m.activo && m.vocalia_id === voc.id && m.cargo_vocalia === 'Sub-encargado'
                );
                const used = (enc ? 1 : 0) + (sub ? 1 : 0);

                return (
                  <tr key={voc.id}>
                    <td className="px-4 py-3 font-medium text-slate-900">{voc.nombre}</td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {enc ? (
                        <div className="flex items-center gap-2">
                          <span>
                            {enc.nombre} {enc.apellidos.split(' ')[0]}
                          </span>
                          {permissions.canManageConfiguracion && (
                            <button
                              type="button"
                              onClick={() => updateMemberPin(enc.id, '1234')}
                              className="text-slate-400 hover:text-[#0F294A] hover:underline cursor-pointer"
                              title="Restablecer PIN a 1234"
                            >
                              (Reset PIN)
                            </button>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400">Vacante</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {sub ? (
                        <div className="flex items-center gap-2">
                          <span>
                            {sub.nombre} {sub.apellidos.split(' ')[0]}
                          </span>
                          {permissions.canManageConfiguracion && (
                            <button
                              type="button"
                              onClick={() => updateMemberPin(sub.id, '1234')}
                              className="text-slate-400 hover:text-[#0F294A] hover:underline cursor-pointer"
                              title="Restablecer PIN a 1234"
                            >
                              (Reset PIN)
                            </button>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400">Vacante</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-slate-600 tabular-nums">
                      {used}/2
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2-Column Catalog Administration */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Vocalías del CG */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-[#0F294A]">Vocalías del Centro Guía</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Definen la matriz de permisos (RBAC) y la carpeta asignada en Google Drive.
          </p>

          <div className="mt-4 divide-y divide-slate-100">
            {state.vocalias.map((voc) => (
              <div key={voc.id} className="flex items-start justify-between gap-3 py-2.5">
                <div>
                  <div className="text-sm font-medium text-slate-900">{voc.nombre}</div>
                  <div className="text-xs text-slate-500">{voc.descripcion}</div>
                </div>
                <span className="shrink-0 font-mono text-xs text-slate-600">{voc.rol_permiso}</span>
              </div>
            ))}
          </div>

          {permissions.canManageConfiguracion && (
            <form
              onSubmit={handleAddVocalia}
              className="mt-5 space-y-3 border-t border-slate-200 pt-4"
            >
              <div className="text-xs font-semibold text-[#0F294A]">Agregar nueva vocalía CG</div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  required
                  type="text"
                  placeholder="Nombre de la vocalía"
                  value={vocNombre}
                  onChange={(e) => setVocNombre(e.target.value)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                />
                <select
                  value={vocPermiso}
                  onChange={(e) => setVocPermiso(e.target.value as RolPermiso)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                >
                  <option value="AREA">Permiso de Área (Asistencia + Carpeta)</option>
                  <option value="SECRETARIA">Permiso UCL / Secretaría</option>
                  <option value="FINANZAS">Permiso Administración / Finanzas</option>
                  <option value="COORDINACION">Permiso Coordinación (Admin)</option>
                </select>
              </div>
              <input
                type="text"
                placeholder="Descripción breve de responsabilidades"
                value={vocDesc}
                onChange={(e) => setVocDesc(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={crearCarpetaArea}
                    onChange={(e) => setCrearCarpetaArea(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-[#0F294A]"
                  />
                  Crear carpeta propia en Drive
                </label>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#183B66] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Agregar vocalía
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Vocalías / Puestos del Encuentro */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-[#0F294A]">Vocalías del Encuentro</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Áreas asignables en el equipo de servicio de cada retiro, independientes de la vocalía
            anual del CG.
          </p>

          <div className="mt-4 divide-y divide-slate-100">
            {state.puestosServicio.map((puesto) => (
              <div key={puesto.id} className="flex items-center justify-between gap-3 py-2.5">
                <div>
                  <div
                    className={`text-sm font-medium ${
                      puesto.activo ? 'text-slate-900' : 'text-slate-400 line-through'
                    }`}
                  >
                    {puesto.nombre}
                  </div>
                  <div className="text-xs text-slate-500">{puesto.descripcion}</div>
                </div>
                {permissions.canManageConfiguracion ? (
                  <button
                    type="button"
                    onClick={() => togglePuestoServicio(puesto.id)}
                    className={`shrink-0 text-xs font-medium hover:underline cursor-pointer ${
                      puesto.activo ? 'text-emerald-700' : 'text-slate-400'
                    }`}
                  >
                    {puesto.activo ? 'Activo' : 'Inactivo'}
                  </button>
                ) : (
                  <span className="text-xs text-slate-500">
                    {puesto.activo ? 'Activo' : 'Inactivo'}
                  </span>
                )}
              </div>
            ))}
          </div>

          {permissions.canManageConfiguracion && (
            <form
              onSubmit={handleAddPuesto}
              className="mt-5 space-y-3 border-t border-slate-200 pt-4"
            >
              <div className="text-xs font-semibold text-[#0F294A]">
                Agregar vocalía de encuentro
              </div>
              <input
                required
                type="text"
                placeholder="Ej. Botiquín"
                value={puestoNombre}
                onChange={(e) => setPuestoNombre(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
              />
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  placeholder="Descripción breve"
                  value={puestoDesc}
                  onChange={(e) => setPuestoDesc(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F294A] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#183B66] whitespace-nowrap cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Agregar
                </button>
              </div>
            </form>
          )}
        </section>
      </div>

      {/* Backups Section */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-[#0F294A]" />
              <h2 className="text-base font-semibold text-[#0F294A]">
                Respaldo de base de datos hacia Google Drive
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Exporta todas las tablas actuales en JSON o CSV, archiva una copia en la carpeta
              &ldquo;Respaldos D1&rdquo; y descarga el archivo localmente.
            </p>
          </div>

          {permissions.canManageConfiguracion && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleBackupDownload('JSON')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#183B66] whitespace-nowrap cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Respaldar JSON
              </button>
              <button
                type="button"
                onClick={() => handleBackupDownload('CSV')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Respaldar CSV
              </button>
            </div>
          )}
        </div>

        <div className="mt-4 overflow-x-auto border-t border-slate-100 pt-3">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-xs font-medium text-slate-500">
                <th className="py-2 pr-4">Archivo generado</th>
                <th className="py-2 pr-4">Formato</th>
                <th className="py-2 pr-4">Generado por</th>
                <th className="py-2 pr-4">Fecha</th>
                <th className="py-2 text-right">Tamaño</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.respaldos.map((bk) => (
                <tr key={bk.id}>
                  <td className="py-2.5 pr-4 font-mono text-xs font-medium text-slate-900">
                    {bk.nombre_archivo}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-xs text-slate-600">{bk.formato}</td>
                  <td className="py-2.5 pr-4 text-xs text-slate-600">
                    {getMemberName(bk.generado_por)}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-xs text-slate-500 tabular-nums">
                    {bk.created_at}
                  </td>
                  <td className="py-2.5 text-right font-mono text-xs text-slate-500 tabular-nums">
                    {formatBytes(bk.tamano_bytes)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* PWA Installation & Demo Reset Controls */}
      <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#0F294A]">
            Aplicación local y datos de prueba
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Los cambios se guardan en este navegador sin conexión a servidores externos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <PWAInstallButton variant="card" />
          <button
            type="button"
            onClick={resetDemoData}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Restablecer datos ficticios
          </button>
        </div>
      </section>
    </div>
  );
};
