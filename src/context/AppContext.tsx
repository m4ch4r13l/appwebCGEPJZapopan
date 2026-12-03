import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { DRIVE_ROOT_ID, INITIAL_STATE } from '../data/mockData';
import { getPermissions, type PermissionMatrix } from '../lib/permissions';
import type {
  AppState,
  ArchivoDrive,
  CargoVocalia,
  Encuentro,
  EstadoAsistencia,
  EstatusPago,
  FaseEncuentro,
  Miembro,
  MovimientoFinanciero,
  Reunion,
  RolPermiso,
  Viviente,
  Vocalia,
} from '../types';

const STORAGE_KEY = 'epj_zapopan_local_state_v2';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'info' | 'error';
}

export interface ActionResult {
  ok: boolean;
  error?: string;
}

interface AppContextValue {
  state: AppState;
  isAuthenticated: boolean;
  currentUser: Miembro;
  currentVocalia: Vocalia;
  permissions: PermissionMatrix;
  loginAccounts: Miembro[];
  toasts: ToastMessage[];
  notify: (text: string, tone?: 'success' | 'info' | 'error') => void;
  dismissToast: (id: number) => void;
  loginWithPin: (memberId: number, pin: string) => ActionResult;
  logout: () => void;
  updateMemberPin: (memberId: number, newPin: string) => ActionResult;
  resetDemoData: () => void;

  // Miembros (con validación estricta de máx. 2 encargados por vocalía)
  addMiembro: (input: Omit<Miembro, 'id' | 'pin'> & { pin?: string }) => ActionResult;
  updateMiembro: (id: number, patch: Partial<Miembro>) => ActionResult;

  // Encuentros, Vivientes y Equipo de Servicio
  createEncuentro: (
    input: Omit<
      Encuentro,
      'id' | 'drive_folder_id' | 'drive_comprobantes_folder_id' | 'drive_finanzas_folder_id'
    >
  ) => Encuentro;
  updateEncuentroFase: (id: number, fase: FaseEncuentro) => void;
  addViviente: (input: Omit<Viviente, 'id' | 'pago_validado_por' | 'pago_validado_at'>) => void;
  updateVivientePago: (
    vivienteId: number,
    estatus_pago: EstatusPago,
    monto_pagado: number,
    validar?: boolean
  ) => void;
  attachVivienteComprobante: (vivienteId: number, file: File) => void;
  assignEquipoServicio: (encuentroId: number, miembroId: number, puestoId: number, notas?: string) => void;
  removeEquipoServicio: (assignmentId: number) => void;

  // Finanzas
  addMovimiento: (
    input: Omit<
      MovimientoFinanciero,
      'id' | 'registrado_por' | 'anulado' | 'comprobante_drive_file_id' | 'comprobante_nombre'
    >,
    file?: File | null
  ) => void;
  anularMovimiento: (id: number, motivo: string) => void;

  // Asistencia
  createReunion: (input: Omit<Reunion, 'id'>) => Reunion;
  setAsistencia: (reunionId: number, miembroId: number, estado: EstadoAsistencia, observaciones?: string) => void;
  markAllPresent: (reunionId: number, miembroIds: number[]) => void;

  // Archivos (Google Drive simulado)
  createDriveFolder: (parentFolderId: string, nombre: string) => void;
  uploadDriveFile: (parentFolderId: string, file: File) => void;
  deleteDriveItem: (driveFileId: string) => void;

  // Configuración y Respaldos
  addVocalia: (nombre: string, descripcion: string, rol_permiso: RolPermiso, crearCarpetaDrive: boolean) => void;
  addPuestoServicio: (nombre: string, descripcion: string) => void;
  togglePuestoServicio: (id: number) => void;
  generateBackup: (formato: 'JSON' | 'CSV') => { filename: string; content: string; mime: string };
}

const AppContext = createContext<AppContextValue | null>(null);

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || !Array.isArray(parsed.miembros) || !Array.isArray(parsed.vocalias)) {
      return INITIAL_STATE;
    }
    return parsed;
  } catch {
    return INITIAL_STATE;
  }
}

function nextId(items: { id: number }[]): number {
  return items.reduce((max, item) => (item.id > max ? item.id : max), 0) + 1;
}

export function hasAccountEligibility(miembro: Miembro, vocalias: Vocalia[]): boolean {
  if (!miembro.activo) return false;
  if (miembro.cargo_vocalia !== 'Encargado' && miembro.cargo_vocalia !== 'Sub-encargado') {
    return false;
  }
  const voc = vocalias.find((v) => v.id === miembro.vocalia_id);
  return Boolean(voc && voc.activa && voc.rol_permiso !== 'BASE');
}

function validateVocaliaLeadershipSlot(
  miembros: Miembro[],
  vocalias: Vocalia[],
  vocaliaId: number,
  cargo: CargoVocalia,
  activo: boolean,
  excludeMemberId?: number
): ActionResult {
  if (!activo || cargo === 'Ninguno') return { ok: true };

  const vocalia = vocalias.find((v) => v.id === vocaliaId);
  if (!vocalia) return { ok: false, error: 'Vocalía no encontrada.' };

  if (vocalia.rol_permiso === 'BASE') {
    return {
      ok: false,
      error: 'Dirigente Base no tiene cuenta de vocalía. Asigna primero una vocalía del Centro Guía.',
    };
  }

  const activeLeadsInVocalia = miembros.filter(
    (m) =>
      m.id !== excludeMemberId &&
      m.activo &&
      m.vocalia_id === vocaliaId &&
      (m.cargo_vocalia === 'Encargado' || m.cargo_vocalia === 'Sub-encargado')
  );

  const sameSlot = activeLeadsInVocalia.find((m) => m.cargo_vocalia === cargo);
  if (sameSlot) {
    return {
      ok: false,
      error: `${vocalia.nombre} ya tiene un ${cargo} asignado (${sameSlot.nombre} ${sameSlot.apellidos.split(' ')[0]}). Solo puede haber 1 Encargado y 1 Sub-encargado por vocalía.`,
    };
  }

  if (activeLeadsInVocalia.length >= 2) {
    return {
      ok: false,
      error: `${vocalia.nombre} ya alcanzó el máximo permitido de 2 encargados (Encargado y Sub-encargado).`,
    };
  }

  return { ok: true };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(() => loadState());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const notify = (text: string, tone: 'success' | 'info' | 'error' = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  };

  const dismissToast = (id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const loginAccounts = useMemo(
    () =>
      state.miembros
        .filter((m) => hasAccountEligibility(m, state.vocalias))
        .sort((a, b) => {
          const va = state.vocalias.find((v) => v.id === a.vocalia_id)?.orden_visual ?? 99;
          const vb = state.vocalias.find((v) => v.id === b.vocalia_id)?.orden_visual ?? 99;
          if (va !== vb) return va - vb;
          if (a.cargo_vocalia !== b.cargo_vocalia) {
            return a.cargo_vocalia === 'Encargado' ? -1 : 1;
          }
          return a.nombre.localeCompare(b.nombre, 'es');
        }),
    [state.miembros, state.vocalias]
  );

  const authenticatedMember = useMemo(() => {
    if (state.currentUserId === null) return null;
    const found = state.miembros.find((m) => m.id === state.currentUserId);
    if (!found || !hasAccountEligibility(found, state.vocalias)) return null;
    return found;
  }, [state.currentUserId, state.miembros, state.vocalias]);

  const isAuthenticated = Boolean(authenticatedMember);

  const currentUser = authenticatedMember ?? state.miembros[0];

  const currentVocalia = useMemo(
    () => state.vocalias.find((v) => v.id === currentUser.vocalia_id) ?? state.vocalias[0],
    [state.vocalias, currentUser]
  );

  const permissions = useMemo(
    () => getPermissions(currentVocalia.rol_permiso),
    [currentVocalia.rol_permiso]
  );

  const loginWithPin = (memberId: number, pin: string): ActionResult => {
    const member = state.miembros.find((m) => m.id === memberId);
    if (!member || !hasAccountEligibility(member, state.vocalias)) {
      return {
        ok: false,
        error: 'Esta cuenta no está autorizada. Solo Encargados y Sub-encargados de vocalía tienen acceso.',
      };
    }
    const cleanPin = pin.trim();
    if (!/^\d{4}$/.test(cleanPin)) {
      return { ok: false, error: 'Ingresa un PIN numérico de 4 dígitos.' };
    }
    if ((member.pin || '1234') !== cleanPin) {
      return { ok: false, error: 'PIN incorrecto. Verifica tus 4 dígitos e inténtalo de nuevo.' };
    }
    const voc = state.vocalias.find((v) => v.id === member.vocalia_id);
    setState((prev) => ({ ...prev, currentUserId: member.id }));
    notify(`Bienvenido, ${member.nombre} (${member.cargo_vocalia} de ${voc?.nombre ?? 'Vocalía'})`);
    return { ok: true };
  };

  const logout = () => {
    setState((prev) => ({ ...prev, currentUserId: null }));
    notify('Sesión cerrada correctamente.', 'info');
  };

  const updateMemberPin = (memberId: number, newPin: string): ActionResult => {
    const clean = newPin.trim();
    if (!/^\d{4}$/.test(clean)) {
      notify('El PIN debe contener exactamente 4 dígitos numéricos.', 'error');
      return { ok: false, error: 'El PIN debe contener exactamente 4 dígitos numéricos.' };
    }
    setState((prev) => ({
      ...prev,
      miembros: prev.miembros.map((m) => (m.id === memberId ? { ...m, pin: clean } : m)),
    }));
    notify('PIN de 4 dígitos actualizado correctamente.');
    return { ok: true };
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(INITIAL_STATE);
    notify('Datos ficticios restablecidos. PIN por defecto: 1234.', 'info');
  };

  // --- Miembros ---
  const addMiembro: AppContextValue['addMiembro'] = (input) => {
    const targetVocalia = state.vocalias.find((v) => v.id === input.vocalia_id);
    const normalizedCargo: CargoVocalia =
      targetVocalia?.rol_permiso === 'BASE' ? 'Ninguno' : input.cargo_vocalia;

    const validation = validateVocaliaLeadershipSlot(
      state.miembros,
      state.vocalias,
      input.vocalia_id,
      normalizedCargo,
      input.activo
    );
    if (!validation.ok) {
      notify(validation.error ?? 'No se pudo asignar el cargo en esta vocalía.', 'error');
      return validation;
    }

    const pin = input.pin && /^\d{4}$/.test(input.pin) ? input.pin : '1234';
    setState((prev) => ({
      ...prev,
      miembros: [
        ...prev.miembros,
        {
          ...input,
          cargo_vocalia: normalizedCargo,
          pin,
          id: nextId(prev.miembros),
        },
      ],
    }));
    notify(
      normalizedCargo !== 'Ninguno'
        ? `${input.nombre} ${input.apellidos} registrado como ${normalizedCargo} (PIN default: ${pin}).`
        : `Dirigente ${input.nombre} ${input.apellidos} registrado en el padrón.`
    );
    return { ok: true };
  };

  const updateMiembro: AppContextValue['updateMiembro'] = (id, patch) => {
    const existing = state.miembros.find((m) => m.id === id);
    if (!existing) return { ok: false, error: 'Dirigente no encontrado.' };

    const nextVocaliaId = patch.vocalia_id ?? existing.vocalia_id;
    const nextVocalia = state.vocalias.find((v) => v.id === nextVocaliaId);
    let nextCargo: CargoVocalia = patch.cargo_vocalia ?? existing.cargo_vocalia;
    const nextActivo = patch.activo ?? existing.activo;

    if (nextVocalia?.rol_permiso === 'BASE') {
      nextCargo = 'Ninguno';
    }

    const validation = validateVocaliaLeadershipSlot(
      state.miembros,
      state.vocalias,
      nextVocaliaId,
      nextCargo,
      nextActivo,
      id
    );

    if (!validation.ok) {
      notify(validation.error ?? 'Conflicto de encargados en vocalía.', 'error');
      return validation;
    }

    setState((prev) => ({
      ...prev,
      miembros: prev.miembros.map((m) =>
        m.id === id ? { ...m, ...patch, vocalia_id: nextVocaliaId, cargo_vocalia: nextCargo } : m
      ),
    }));
    notify('Datos del dirigente actualizados.');
    return { ok: true };
  };

  // --- Encuentros ---
  const createEncuentro: AppContextValue['createEncuentro'] = (input) => {
    const id = nextId(state.encuentros);
    const stamp = `${input.numero_edicion}-${Date.now().toString(36)}`;
    const drive_folder_id = `drv-enc-${stamp}`;
    const drive_comprobantes_folder_id = `drv-enc-${stamp}-comp`;
    const drive_finanzas_folder_id = `drv-enc-${stamp}-fin`;
    const today = new Date().toISOString().slice(0, 10);
    const actorId = state.currentUserId ?? 1;

    const created: Encuentro = {
      ...input,
      id,
      drive_folder_id,
      drive_comprobantes_folder_id,
      drive_finanzas_folder_id,
    };

    setState((prev) => {
      const baseFileId = nextId(prev.archivos);
      const newFolders: ArchivoDrive[] = [
        {
          id: baseFileId,
          drive_file_id: drive_folder_id,
          nombre: `Encuentro #${input.numero_edicion} - ${input.nombre}`,
          mime_type: 'application/vnd.google-apps.folder',
          tamano_bytes: 0,
          parent_folder_id: 'drv-encuentros',
          es_carpeta: true,
          modulo_origen: 'Encuentro',
          entidad_id: id,
          subido_por: actorId,
          created_at: today,
        },
        {
          id: baseFileId + 1,
          drive_file_id: drive_comprobantes_folder_id,
          nombre: 'Comprobantes Vivientes',
          mime_type: 'application/vnd.google-apps.folder',
          tamano_bytes: 0,
          parent_folder_id: drive_folder_id,
          es_carpeta: true,
          modulo_origen: 'Viviente',
          entidad_id: id,
          subido_por: actorId,
          created_at: today,
        },
        {
          id: baseFileId + 2,
          drive_file_id: drive_finanzas_folder_id,
          nombre: 'Tickets y Finanzas',
          mime_type: 'application/vnd.google-apps.folder',
          tamano_bytes: 0,
          parent_folder_id: drive_folder_id,
          es_carpeta: true,
          modulo_origen: 'Finanzas',
          entidad_id: id,
          subido_por: actorId,
          created_at: today,
        },
      ];

      return {
        ...prev,
        encuentros: [created, ...prev.encuentros],
        archivos: [...prev.archivos, ...newFolders],
      };
    });

    notify(`Encuentro #${input.numero_edicion} creado junto con su carpeta en Drive.`);
    return created;
  };

  const updateEncuentroFase = (id: number, fase: FaseEncuentro) => {
    setState((prev) => ({
      ...prev,
      encuentros: prev.encuentros.map((e) => (e.id === id ? { ...e, fase } : e)),
    }));
    notify(`Fase del encuentro actualizada a "${fase}".`);
  };

  const addViviente: AppContextValue['addViviente'] = (input) => {
    setState((prev) => ({
      ...prev,
      vivientes: [
        ...prev.vivientes,
        {
          ...input,
          id: nextId(prev.vivientes),
          pago_validado_por: null,
          pago_validado_at: null,
        },
      ],
    }));
    notify(`Viviente ${input.nombre_completo} inscrito.`);
  };

  const updateVivientePago = (
    vivienteId: number,
    estatus_pago: EstatusPago,
    monto_pagado: number,
    validar = false
  ) => {
    const today = new Date().toISOString().slice(0, 10);
    setState((prev) => ({
      ...prev,
      vivientes: prev.vivientes.map((v) =>
        v.id === vivienteId
          ? {
              ...v,
              estatus_pago,
              monto_pagado,
              pago_validado_por: validar ? (prev.currentUserId ?? 1) : v.pago_validado_por,
              pago_validado_at: validar ? today : v.pago_validado_at,
            }
          : v
      ),
    }));
    notify(validar ? 'Pago validado y actualizado correctamente.' : 'Estatus de pago actualizado.');
  };

  const attachVivienteComprobante = (vivienteId: number, file: File) => {
    const viviente = state.vivientes.find((v) => v.id === vivienteId);
    if (!viviente) return;
    const encuentro = state.encuentros.find((e) => e.id === viviente.encuentro_id);
    const parentFolder = encuentro?.drive_comprobantes_folder_id ?? 'drv-encuentros';
    const previewUrl = URL.createObjectURL(file);
    const driveId = `drv-comp-${Date.now().toString(36)}`;
    const today = new Date().toISOString().slice(0, 10);

    setState((prev) => ({
      ...prev,
      vivientes: prev.vivientes.map((v) =>
        v.id === vivienteId ? { ...v, comprobante_drive_file_id: driveId } : v
      ),
      archivos: [
        ...prev.archivos,
        {
          id: nextId(prev.archivos),
          drive_file_id: driveId,
          nombre: file.name,
          mime_type: file.type || 'application/octet-stream',
          tamano_bytes: file.size,
          parent_folder_id: parentFolder,
          es_carpeta: false,
          modulo_origen: 'Viviente',
          entidad_id: viviente.encuentro_id,
          subido_por: prev.currentUserId ?? 1,
          created_at: today,
          preview_url: previewUrl,
        },
      ],
    }));
    notify(`Comprobante "${file.name}" vinculado al viviente.`);
  };

  const assignEquipoServicio = (
    encuentroId: number,
    miembroId: number,
    puestoId: number,
    notas?: string
  ) => {
    const duplicate = state.equipoServicio.some(
      (eq) =>
        eq.encuentro_id === encuentroId &&
        eq.miembro_id === miembroId &&
        eq.puesto_servicio_id === puestoId
    );
    if (duplicate) {
      notify('Ese dirigente ya tiene asignado ese puesto en este encuentro.', 'error');
      return;
    }
    setState((prev) => ({
      ...prev,
      equipoServicio: [
        ...prev.equipoServicio,
        {
          id: nextId(prev.equipoServicio),
          encuentro_id: encuentroId,
          miembro_id: miembroId,
          puesto_servicio_id: puestoId,
          notas,
        },
      ],
    }));
    notify('Dirigente asignado al equipo de servicio.');
  };

  const removeEquipoServicio = (assignmentId: number) => {
    setState((prev) => ({
      ...prev,
      equipoServicio: prev.equipoServicio.filter((eq) => eq.id !== assignmentId),
    }));
    notify('Asignación retirada del equipo de servicio.', 'info');
  };

  // --- Finanzas ---
  const addMovimiento: AppContextValue['addMovimiento'] = (input, file) => {
    const today = new Date().toISOString().slice(0, 10);
    const actorId = state.currentUserId ?? 1;
    let driveFileId: string | null = null;
    let fileName: string | null = null;
    let newArchivo: ArchivoDrive | null = null;

    if (file) {
      driveFileId = `drv-fin-${Date.now().toString(36)}`;
      fileName = file.name;
      const encuentro = input.encuentro_id
        ? state.encuentros.find((e) => e.id === input.encuentro_id)
        : null;
      const parentFolderId = encuentro?.drive_finanzas_folder_id ?? 'drv-finanzas';
      newArchivo = {
        id: nextId(state.archivos),
        drive_file_id: driveFileId,
        nombre: file.name,
        mime_type: file.type || 'application/pdf',
        tamano_bytes: file.size,
        parent_folder_id: parentFolderId,
        es_carpeta: false,
        modulo_origen: 'Finanzas',
        entidad_id: input.encuentro_id,
        vocalia_id: 3,
        subido_por: actorId,
        created_at: today,
        preview_url: URL.createObjectURL(file),
      };
    }

    setState((prev) => ({
      ...prev,
      movimientos: [
        {
          ...input,
          id: nextId(prev.movimientos),
          comprobante_drive_file_id: driveFileId,
          comprobante_nombre: fileName,
          registrado_por: actorId,
          anulado: false,
        },
        ...prev.movimientos,
      ],
      archivos: newArchivo ? [...prev.archivos, newArchivo] : prev.archivos,
    }));

    notify(
      file
        ? `${input.tipo} registrado y comprobante archivado en Drive.`
        : `${input.tipo} registrado correctamente.`
    );
  };

  const anularMovimiento = (id: number, motivo: string) => {
    setState((prev) => ({
      ...prev,
      movimientos: prev.movimientos.map((m) =>
        m.id === id ? { ...m, anulado: true, motivo_anulacion: motivo } : m
      ),
    }));
    notify('Movimiento anulado en el registro contable.', 'info');
  };

  // --- Asistencia ---
  const createReunion = (input: Omit<Reunion, 'id'>) => {
    const created: Reunion = { ...input, id: nextId(state.reuniones) };
    setState((prev) => ({
      ...prev,
      reuniones: [created, ...prev.reuniones],
    }));
    notify(`Reunión "${input.titulo}" creada para pase de lista.`);
    return created;
  };

  const setAsistencia = (
    reunionId: number,
    miembroId: number,
    estado: EstadoAsistencia,
    observaciones?: string
  ) => {
    setState((prev) => {
      const existing = prev.asistencias.find(
        (a) => a.reunion_id === reunionId && a.miembro_id === miembroId
      );
      if (existing) {
        return {
          ...prev,
          asistencias: prev.asistencias.map((a) =>
            a.id === existing.id
              ? { ...a, estado, observaciones: observaciones ?? a.observaciones }
              : a
          ),
        };
      }
      return {
        ...prev,
        asistencias: [
          ...prev.asistencias,
          {
            id: nextId(prev.asistencias),
            reunion_id: reunionId,
            miembro_id: miembroId,
            estado,
            observaciones,
          },
        ],
      };
    });
  };

  const markAllPresent = (reunionId: number, miembroIds: number[]) => {
    setState((prev) => {
      const updated = [...prev.asistencias];
      let next = nextId(updated);
      for (const mId of miembroIds) {
        const idx = updated.findIndex((a) => a.reunion_id === reunionId && a.miembro_id === mId);
        if (idx >= 0) {
          updated[idx] = { ...updated[idx], estado: 'Presente' };
        } else {
          updated.push({ id: next++, reunion_id: reunionId, miembro_id: mId, estado: 'Presente' });
        }
      }
      return { ...prev, asistencias: updated };
    });
    notify('Se marcó Presente a todos los dirigentes listados.');
  };

  // --- Archivos Drive ---
  const createDriveFolder = (parentFolderId: string, nombre: string) => {
    const clean = nombre.trim();
    if (!clean) return;
    const today = new Date().toISOString().slice(0, 10);
    setState((prev) => ({
      ...prev,
      archivos: [
        ...prev.archivos,
        {
          id: nextId(prev.archivos),
          drive_file_id: `drv-dir-${Date.now().toString(36)}`,
          nombre: clean,
          mime_type: 'application/vnd.google-apps.folder',
          tamano_bytes: 0,
          parent_folder_id: parentFolderId,
          es_carpeta: true,
          modulo_origen: 'General',
          subido_por: prev.currentUserId ?? 1,
          created_at: today,
        },
      ],
    }));
    notify(`Carpeta "${clean}" creada.`);
  };

  const uploadDriveFile = (parentFolderId: string, file: File) => {
    const today = new Date().toISOString().slice(0, 10);
    const previewUrl = URL.createObjectURL(file);
    setState((prev) => ({
      ...prev,
      archivos: [
        ...prev.archivos,
        {
          id: nextId(prev.archivos),
          drive_file_id: `drv-up-${Date.now().toString(36)}`,
          nombre: file.name,
          mime_type: file.type || 'application/octet-stream',
          tamano_bytes: file.size,
          parent_folder_id: parentFolderId,
          es_carpeta: false,
          modulo_origen: 'General',
          subido_por: prev.currentUserId ?? 1,
          created_at: today,
          preview_url: previewUrl,
        },
      ],
    }));
    notify(`Archivo "${file.name}" subido a la carpeta actual.`);
  };

  const deleteDriveItem = (driveFileId: string) => {
    setState((prev) => {
      const toRemove = new Set<string>([driveFileId]);
      let added = true;
      while (added) {
        added = false;
        for (const item of prev.archivos) {
          if (toRemove.has(item.parent_folder_id) && !toRemove.has(item.drive_file_id)) {
            toRemove.add(item.drive_file_id);
            added = true;
          }
        }
      }
      return {
        ...prev,
        archivos: prev.archivos.filter((a) => !toRemove.has(a.drive_file_id)),
      };
    });
    notify('Elemento eliminado del explorador.', 'info');
  };

  // --- Configuración ---
  const addVocalia = (
    nombre: string,
    descripcion: string,
    rol_permiso: RolPermiso,
    crearCarpetaDrive: boolean
  ) => {
    const clean = nombre.trim();
    if (!clean) return;
    const today = new Date().toISOString().slice(0, 10);
    const folderId = crearCarpetaDrive ? `drv-area-${Date.now().toString(36)}` : null;

    setState((prev) => {
      const newVocId = nextId(prev.vocalias);
      const nextArchivos =
        crearCarpetaDrive && folderId
          ? [
              ...prev.archivos,
              {
                id: nextId(prev.archivos),
                drive_file_id: folderId,
                nombre: clean,
                mime_type: 'application/vnd.google-apps.folder',
                tamano_bytes: 0,
                parent_folder_id: DRIVE_ROOT_ID,
                es_carpeta: true,
                modulo_origen: 'Area' as const,
                vocalia_id: newVocId,
                subido_por: prev.currentUserId ?? 1,
                created_at: today,
              },
            ]
          : prev.archivos;

      return {
        ...prev,
        vocalias: [
          ...prev.vocalias,
          {
            id: newVocId,
            nombre: clean,
            descripcion: descripcion.trim() || 'Vocalía del Centro Guía',
            rol_permiso,
            drive_folder_id: folderId,
            orden_visual: prev.vocalias.length + 1,
            activa: true,
          },
        ],
        archivos: nextArchivos,
      };
    });
    notify(`Vocalía "${clean}" creada correctamente.`);
  };

  const addPuestoServicio = (nombre: string, descripcion: string) => {
    const clean = nombre.trim();
    if (!clean) return;
    setState((prev) => ({
      ...prev,
      puestosServicio: [
        ...prev.puestosServicio,
        {
          id: nextId(prev.puestosServicio),
          nombre: clean,
          descripcion: descripcion.trim() || 'Vocalía / puesto de servicio del Encuentro',
          orden: prev.puestosServicio.length + 1,
          activo: true,
        },
      ],
    }));
    notify(`Vocalía de encuentro "${clean}" agregada.`);
  };

  const togglePuestoServicio = (id: number) => {
    setState((prev) => ({
      ...prev,
      puestosServicio: prev.puestosServicio.map((p) =>
        p.id === id ? { ...p, activo: !p.activo } : p
      ),
    }));
  };

  const generateBackup = (formato: 'JSON' | 'CSV') => {
    const now = new Date();
    const dateStamp = now.toISOString().slice(0, 10);
    const timeStamp = now.toTimeString().slice(0, 5);
    const filename = `respaldo_epj_zapopan_${dateStamp}.${formato.toLowerCase()}`;
    let content = '';
    let mime = 'application/json';
    const actorId = state.currentUserId ?? 1;

    if (formato === 'JSON') {
      content = JSON.stringify(
        {
          generado_en: now.toISOString(),
          centro: 'Centro Guía EPJ - Zapopan',
          tablas: {
            vocalias: state.vocalias,
            vocalias_encuentro: state.puestosServicio,
            miembros: state.miembros.map(({ pin: _pin, ...rest }) => rest),
            encuentros: state.encuentros,
            equipo_servicio: state.equipoServicio,
            vivientes: state.vivientes,
            movimientos_financieros: state.movimientos,
            reuniones: state.reuniones,
            asistencias: state.asistencias,
          },
        },
        null,
        2
      );
    } else {
      mime = 'text/csv;charset=utf-8';
      const rows = [
        ['Tipo', 'ID', 'Nombre / Concepto', 'Detalle', 'Fecha / Estatus'],
        ...state.miembros.map((m) => [
          'Miembro',
          String(m.id),
          `${m.nombre} ${m.apellidos}`,
          `${state.vocalias.find((v) => v.id === m.vocalia_id)?.nombre ?? ''} (${m.cargo_vocalia})`,
          m.activo ? 'Activo' : 'Inactivo',
        ]),
        ...state.encuentros.map((e) => [
          'Encuentro',
          String(e.id),
          e.nombre,
          e.sede,
          `${e.fase} (${e.fecha_inicio})`,
        ]),
        ...state.movimientos.map((mv) => [
          `Finanzas-${mv.tipo}`,
          String(mv.id),
          mv.concepto,
          `$${mv.monto.toFixed(2)} (${mv.alcance})`,
          mv.fecha_movimiento,
        ]),
      ];
      content = rows
        .map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
        .join('\n');
    }

    const bytes = new Blob([content], { type: mime }).size;
    const driveId = `drv-backup-${Date.now().toString(36)}`;

    setState((prev) => ({
      ...prev,
      respaldos: [
        {
          id: nextId(prev.respaldos),
          formato,
          drive_file_id: driveId,
          nombre_archivo: filename,
          tamano_bytes: bytes,
          generado_por: actorId,
          created_at: `${dateStamp} ${timeStamp}`,
        },
        ...prev.respaldos,
      ],
      archivos: [
        ...prev.archivos,
        {
          id: nextId(prev.archivos),
          drive_file_id: driveId,
          nombre: filename,
          mime_type: mime,
          tamano_bytes: bytes,
          parent_folder_id: 'drv-respaldos',
          es_carpeta: false,
          modulo_origen: 'Respaldo',
          subido_por: actorId,
          created_at: dateStamp,
          preview_text: content.slice(0, 4000),
        },
      ],
    }));

    notify(`Respaldo ${formato} guardado en "Respaldos D1" y listo para descarga.`);
    return { filename, content, mime };
  };

  return (
    <AppContext.Provider
      value={{
        state,
        isAuthenticated,
        currentUser,
        currentVocalia,
        permissions,
        loginAccounts,
        toasts,
        notify,
        dismissToast,
        loginWithPin,
        logout,
        updateMemberPin,
        resetDemoData,
        addMiembro,
        updateMiembro,
        createEncuentro,
        updateEncuentroFase,
        addViviente,
        updateVivientePago,
        attachVivienteComprobante,
        assignEquipoServicio,
        removeEquipoServicio,
        addMovimiento,
        anularMovimiento,
        createReunion,
        setAsistencia,
        markAllPresent,
        createDriveFolder,
        uploadDriveFile,
        deleteDriveItem,
        addVocalia,
        addPuestoServicio,
        togglePuestoServicio,
        generateBackup,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe usarse dentro de AppProvider');
  return ctx;
}
