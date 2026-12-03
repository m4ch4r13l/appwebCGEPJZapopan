import React, { useState } from 'react';
import { Download, FileText, Image as ImageIcon, X } from 'lucide-react';
import type { ArchivoDrive } from '../types';
import { formatBytes, formatDateShort } from '../lib/format';

interface FilePreviewModalProps {
  file: ArchivoDrive | null;
  onClose: () => void;
}

export const FilePreviewModal: React.FC<FilePreviewModalProps> = ({ file, onClose }) => {
  const [imgError, setImgError] = useState(false);

  if (!file) return null;

  const isImage = file.mime_type.startsWith('image/');
  const isPdf = file.mime_type === 'application/pdf';

  const handleDownload = () => {
    if (file.preview_url) {
      const a = document.createElement('a');
      a.href = file.preview_url;
      a.download = file.nombre;
      a.click();
      return;
    }
    const blob = new Blob(
      [file.preview_text ?? `Archivo de prueba: ${file.nombre}\nID Drive: ${file.drive_file_id}`],
      { type: 'text/plain;charset=utf-8' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.nombre;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-[#0F294A]">{file.nombre}</h3>
            <p className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
              {formatBytes(file.tamano_bytes)} · Subido el {formatDateShort(file.created_at)} · ID:{' '}
              {file.drive_file_id}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Descargar
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              aria-label="Cerrar vista previa"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-[#F8FAFC] p-6">
          {isImage && file.preview_url && !imgError ? (
            <div className="flex justify-center">
              <img
                src={file.preview_url}
                alt={file.nombre}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="max-h-[65vh] w-auto rounded-lg border border-slate-200 object-contain bg-white"
              />
            </div>
          ) : isPdf && file.preview_url ? (
            <iframe
              src={file.preview_url}
              title={file.nombre}
              className="h-[65vh] w-full rounded-lg border border-slate-200 bg-white"
            />
          ) : file.preview_text ? (
            <div className="mx-auto max-w-2xl rounded-lg border border-slate-200 bg-white p-6 md:p-8">
              <div className="mb-5 flex items-center justify-between border-b border-slate-200 pb-3">
                <span className="text-xs font-semibold text-[#0F294A]">
                  Centro Guía EPJ - Zapopan
                </span>
                <span className="text-xs text-slate-500 font-mono">
                  {isPdf ? 'Vista previa PDF' : 'Documento'}
                </span>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-800">
                {file.preview_text}
              </pre>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-lg border border-slate-200 bg-white py-14 px-6 text-center">
              {isImage ? (
                <ImageIcon className="h-10 w-10 text-slate-400" />
              ) : (
                <FileText className="h-10 w-10 text-slate-400" />
              )}
              <p className="mt-3 text-sm font-medium text-slate-900">{file.nombre}</p>
              <p className="mt-1 text-xs text-slate-500">
                Vista previa no disponible para este formato. Usa el botón Descargar para abrirlo.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
