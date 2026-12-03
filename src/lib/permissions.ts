import type { ArchivoDrive, RolPermiso, Vocalia } from '../types';

export interface PermissionMatrix {
  canManageMiembros: boolean;
  canManageEncuentros: boolean;
  canManageEquipo: boolean;
  canManageVivientes: boolean;
  canValidatePayments: boolean;
  canViewFinanzas: boolean;
  canManageFinanzas: boolean;
  canManageAsistencia: boolean;
  canManageConfiguracion: boolean;
  canManageAllFiles: boolean;
  canUploadInFinanzas: boolean;
  roleSummary: string;
}

export function getPermissions(role: RolPermiso): PermissionMatrix {
  switch (role) {
    case 'COORDINACION':
      return {
        canManageMiembros: true,
        canManageEncuentros: true,
        canManageEquipo: true,
        canManageVivientes: true,
        canValidatePayments: true,
        canViewFinanzas: true,
        canManageFinanzas: true,
        canManageAsistencia: true,
        canManageConfiguracion: true,
        canManageAllFiles: true,
        canUploadInFinanzas: true,
        roleSummary: 'Acceso total a todos los módulos y configuración del Centro Guía.',
      };
    case 'SECRETARIA':
      return {
        canManageMiembros: true,
        canManageEncuentros: true,
        canManageEquipo: true,
        canManageVivientes: true,
        canValidatePayments: false,
        canViewFinanzas: true,
        canManageFinanzas: false,
        canManageAsistencia: true,
        canManageConfiguracion: false,
        canManageAllFiles: true,
        canUploadInFinanzas: false,
        roleSummary: 'Control total en Miembros, Encuentros y Asistencia. Solo lectura en Finanzas.',
      };
    case 'FINANZAS':
      return {
        canManageMiembros: false,
        canManageEncuentros: false,
        canManageEquipo: false,
        canManageVivientes: false,
        canValidatePayments: true,
        canViewFinanzas: true,
        canManageFinanzas: true,
        canManageAsistencia: false,
        canManageConfiguracion: false,
        canManageAllFiles: false,
        canUploadInFinanzas: true,
        roleSummary: 'Control total en Finanzas y validación de pagos de vivientes. Solo lectura en Miembros y Encuentros.',
      };
    case 'AREA':
      return {
        canManageMiembros: false,
        canManageEncuentros: false,
        canManageEquipo: false,
        canManageVivientes: false,
        canValidatePayments: false,
        canViewFinanzas: false,
        canManageFinanzas: false,
        canManageAsistencia: true,
        canManageConfiguracion: false,
        canManageAllFiles: false,
        canUploadInFinanzas: false,
        roleSummary: 'Acceso a Asistencia, consulta de listas en Encuentros y gestión de su carpeta de área en Archivos.',
      };
    case 'BASE':
    default:
      return {
        canManageMiembros: false,
        canManageEncuentros: false,
        canManageEquipo: false,
        canManageVivientes: false,
        canValidatePayments: false,
        canViewFinanzas: false,
        canManageFinanzas: false,
        canManageAsistencia: false,
        canManageConfiguracion: false,
        canManageAllFiles: false,
        canUploadInFinanzas: false,
        roleSummary: 'Consulta de directorio, encuentros y archivos institucionales.',
      };
  }
}

/**
 * Checks whether a user with a given vocalia can create/upload/delete files inside `currentFolderId`.
 * Walks up the folder ancestry chain to verify if the folder belongs to the user's area or Finanzas.
 */
export function canManageFolder(
  role: RolPermiso,
  userVocalia: Vocalia | undefined,
  currentFolderId: string,
  archivos: ArchivoDrive[]
): boolean {
  if (role === 'COORDINACION') return true;
  if (role === 'SECRETARIA') {
    // Secretaría can manage general, encuentros, and área folders (not Finanzas root/children)
    return !isInsideFolder(currentFolderId, 'drv-finanzas', archivos);
  }
  if (role === 'FINANZAS') {
    return isInsideFolder(currentFolderId, 'drv-finanzas', archivos);
  }
  if (role === 'AREA' && userVocalia?.drive_folder_id) {
    return isInsideFolder(currentFolderId, userVocalia.drive_folder_id, archivos);
  }
  return false;
}

export function isInsideFolder(
  folderId: string,
  targetAncestorId: string,
  archivos: ArchivoDrive[]
): boolean {
  if (folderId === targetAncestorId) return true;
  let current: string | undefined = folderId;
  const visited = new Set<string>();
  while (current && !visited.has(current)) {
    visited.add(current);
    const node = archivos.find((a) => a.drive_file_id === current);
    if (!node) break;
    if (node.parent_folder_id === targetAncestorId) return true;
    current = node.parent_folder_id;
  }
  return false;
}
