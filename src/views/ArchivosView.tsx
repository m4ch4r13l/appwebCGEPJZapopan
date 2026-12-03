import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronRight,
  Eye,
  FileText,
  Folder,
  FolderPlus,
  Image as ImageIcon,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { FilePreviewModal } from '../components/FilePreviewModal';
import { useApp } from '../context/AppContext';
import { DRIVE_ROOT_ID } from '../data/mockData';
import { formatBytes, formatDateShort } from '../lib/format';
import { canManageFolder } from '../lib/permissions';
import type { ArchivoDrive } from '../types';

interface ArchivosViewProps {
  initialFolderId?: string;
}

export const ArchivosView: React.FC<ArchivosViewProps> = ({ initialFolderId }) => {
  const { state, currentVocalia, createDriveFolder, uploadDriveFile, deleteDriveItem } = useApp();

  const [currentFolderId, setCurrentFolderId] = useState<string>(initialFolderId ?? DRIVE_ROOT_ID);
  const [search, setSearch] = useState('');
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [previewFile, setPreviewFile] = useState<ArchivoDrive | null>(null);

  useEffect(() => {
    if (initialFolderId) {
      setCurrentFolderId(initialFolderId);
    }
  }, [initialFolderId]);

  const canWriteHere = useMemo(
    () =>
      canManageFolder(
        currentVocalia.rol_permiso,
        currentVocalia,
        currentFolderId,
        state.archivos
      ),
    [currentVocalia, currentFolderId, state.archivos]
  );

  // Build clickable breadcrumb path from root to currentFolderId
  const breadcrumbs = useMemo(() => {
    const chain: { id: string; name: string }[] = [];
    let cursor = currentFolderId;
    const guard = new Set<string>();

    while (cursor && cursor !== DRIVE_ROOT_ID && !guard.has(cursor)) {
      guard.add(cursor);
      const node = state.archivos.find((a) => a.drive_file_id === cursor);
      if (!node) break;
      chain.unshift({ id: node.drive_file_id, name: node.nombre });
      cursor = node.parent_folder_id;
    }

    chain.unshift({ id: DRIVE_ROOT_ID, name: 'Centro Guía EPJ - Zapopan' });
    return chain;
  }, [currentFolderId, state.archivos]);

  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? state.archivos.filter((a) => a.nombre.toLowerCase().includes(q))
      : state.archivos.filter((a) => a.parent_folder_id === currentFolderId);

    return [...list].sort((a, b) => {
      if (a.es_carpeta !== b.es_carpeta) return a.es_carpeta ? -1 : 1;
      return a.nombre.localeCompare(b.nombre, 'es');
    });
  }, [state.archivos, currentFolderId, search]);

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    createDriveFolder(currentFolderId, newFolderName.trim());
    setNewFolderName('');
    setShowFolderModal(false);
  };

  const getUploaderName = (id: number) => {
    const m = state.miembros.find((mb) => mb.id === id);
    return m ? `${m.nombre} ${m.apellidos.split(' ')[0]}` : 'Sistema';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0F294A]">
            Archivos · Google Drive
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Explorador integrado de la carpeta maestra del Centro Guía con vista previa de PDFs e
            imágenes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {currentVocalia.rol_permiso === 'AREA' &&
            currentVocalia.drive_folder_id &&
            !canWriteHere && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCurrentFolderId(currentVocalia.drive_folder_id!);
                }}
                className="rounded-lg border border-[#0F294A]/25 bg-white px-3.5 py-2 text-xs font-medium text-[#0F294A] hover:bg-slate-50 whitespace-nowrap cursor-pointer"
              >
                Ir a mi carpeta ({currentVocalia.nombre})
              </button>
            )}

          {canWriteHere && (
            <>
              <button
                type="button"
                onClick={() => setShowFolderModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
              >
                <FolderPlus className="h-4 w-4 text-[#0F294A]" />
                Nueva carpeta
              </button>

              <label className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#183B66] whitespace-nowrap cursor-pointer">
                <Upload className="h-4 w-4" />
                Subir documento
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) uploadDriveFile(currentFolderId, file);
                    e.target.value = '';
                  }}
                />
              </label>
            </>
          )}
        </div>
      </div>

      {/* Breadcrumbs & Search */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <nav aria-label="Ruta de carpetas" className="flex flex-wrap items-center gap-1 text-sm">
          {breadcrumbs.map((crumb, index) => {
            const isLast = index === breadcrumbs.length - 1;
            return (
              <React.Fragment key={crumb.id}>
                {index > 0 && <ChevronRight className="h-4 w-4 text-slate-300 shrink-0" />}
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setCurrentFolderId(crumb.id);
                  }}
                  className={`rounded px-1.5 py-0.5 transition-colors cursor-pointer ${
                    isLast
                      ? 'font-semibold text-[#0F294A]'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {crumb.name}
                </button>
              </React.Fragment>
            );
          })}
        </nav>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar en todo Drive..."
            className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] py-1.5 pl-9 pr-3 text-sm focus:border-[#0F294A] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Contextual Permission Helper Line */}
      {!canWriteHere && (
        <p className="text-xs text-slate-500">
          Establecido en modo consulta en esta carpeta para tu vocalía ({currentVocalia.nombre}).
          {currentVocalia.rol_permiso === 'AREA' &&
            ' Puedes subir y gestionar archivos dentro de la carpeta de tu área.'}
          {currentVocalia.rol_permiso === 'FINANZAS' &&
            ' Puedes subir y gestionar archivos dentro de Finanzas y Tesorería.'}
        </p>
      )}

      {/* Files & Folders Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {visibleItems.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-900">Esta carpeta está vacía</p>
            <p className="mt-1 text-xs text-slate-500">
              {canWriteHere
                ? 'Sube un PDF o imagen, o crea una subcarpeta para organizar los documentos.'
                : 'No hay documentos registrados en esta ubicación.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-medium text-slate-500">
                  <th className="px-5 py-3">Nombre</th>
                  <th className="px-5 py-3">Origen</th>
                  <th className="px-5 py-3">Subido por</th>
                  <th className="px-5 py-3">Fecha</th>
                  <th className="px-5 py-3 text-right">Tamaño</th>
                  <th className="px-5 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleItems.map((item) => {
                  const isImage = item.mime_type.startsWith('image/');
                  const canDeleteThis = canManageFolder(
                    currentVocalia.rol_permiso,
                    currentVocalia,
                    item.parent_folder_id,
                    state.archivos
                  );

                  return (
                    <tr key={item.drive_file_id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3">
                        <button
                          type="button"
                          onClick={() => {
                            if (item.es_carpeta) {
                              setSearch('');
                              setCurrentFolderId(item.drive_file_id);
                            } else {
                              setPreviewFile(item);
                            }
                          }}
                          className="flex items-center gap-3 text-left group cursor-pointer"
                        >
                          {item.es_carpeta ? (
                            <Folder className="h-4 w-4 shrink-0 text-[#D4AF37]" />
                          ) : isImage ? (
                            <ImageIcon className="h-4 w-4 shrink-0 text-[#0F294A]" />
                          ) : (
                            <FileText className="h-4 w-4 shrink-0 text-slate-500" />
                          )}
                          <span className="font-medium text-slate-900 group-hover:text-[#0F294A] group-hover:underline">
                            {item.nombre}
                          </span>
                        </button>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-500">
                        {item.modulo_origen}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-600">
                        {getUploaderName(item.subido_por)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 font-mono text-xs text-slate-500 tabular-nums">
                        {formatDateShort(item.created_at)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-right font-mono text-xs text-slate-500 tabular-nums">
                        {item.es_carpeta ? 'Carpeta' : formatBytes(item.tamano_bytes)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-right text-xs">
                        <div className="inline-flex items-center gap-3">
                          {!item.es_carpeta && (
                            <button
                              type="button"
                              onClick={() => setPreviewFile(item)}
                              className="inline-flex items-center gap-1 font-medium text-[#0F294A] hover:underline cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Previsualizar
                            </button>
                          )}
                          {canDeleteThis && item.parent_folder_id !== DRIVE_ROOT_ID && (
                            <button
                              type="button"
                              onClick={() => deleteDriveItem(item.drive_file_id)}
                              className="inline-flex items-center gap-1 text-slate-400 hover:text-rose-700 cursor-pointer"
                              aria-label={`Eliminar ${item.nombre}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Nueva Carpeta */}
      {showFolderModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          onClick={() => setShowFolderModal(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-base font-semibold text-[#0F294A]">Crear subcarpeta</h2>
              <button
                type="button"
                onClick={() => setShowFolderModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateFolder} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Nombre de la carpeta *
                </label>
                <input
                  required
                  type="text"
                  autoFocus
                  placeholder="Ej. Material de Rollos 2026"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#0F294A] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowFolderModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white hover:bg-[#183B66] cursor-pointer"
                >
                  Crear carpeta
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
