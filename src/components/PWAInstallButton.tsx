import React, { useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'sidebar' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'sidebar' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleAction = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  if (variant === 'card') {
    return (
      <>
        <button
          type="button"
          onClick={handleAction}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#183B66] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-4 w-4" />
          Instalar aplicación
        </button>

        {showGuide && (
          <InstallGuideModal isIOS={isIOS} onClose={() => setShowGuide(false)} />
        )}
      </>
    );
  }

  // Only show in sidebar if browser supports prompt or iOS
  if (!isInstallable && !isIOS) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={handleAction}
        className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/8 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-white/14 whitespace-nowrap cursor-pointer"
      >
        <Download className="h-3.5 w-3.5 text-[#D4AF37]" />
        {isIOS ? 'Instalar en iPhone / iPad' : 'Instalar App (PWA)'}
      </button>

      {showGuide && <InstallGuideModal isIOS={isIOS} onClose={() => setShowGuide(false)} />}
    </>
  );
};

const InstallGuideModal: React.FC<{ isIOS: boolean; onClose: () => void }> = ({
  isIOS,
  onClose,
}) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
    <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 text-slate-900">
      <div className="flex items-start justify-between gap-4">
        <h3 className="text-base font-semibold text-[#0F294A]">
          {isIOS ? 'Instalar en iPhone / iPad' : 'Instalar Centro Guía EPJ'}
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          aria-label="Cerrar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      {isIOS ? (
        <ol className="mt-3 space-y-2 text-sm text-slate-600 list-decimal pl-5">
          <li>Pulsa el botón <strong>Compartir</strong> en la barra inferior de Safari.</li>
          <li>Desplázate y elige <strong>Agregar a pantalla de inicio</strong>.</li>
          <li>Confirma con <strong>Agregar</strong> para abrirla como app independiente.</li>
        </ol>
      ) : (
        <p className="mt-3 text-sm text-slate-600 leading-relaxed">
          Desde el menú del navegador (Chrome, Edge o Brave), selecciona{' '}
          <strong>Instalar aplicación</strong> o el icono de instalación en la barra de direcciones
          para anclar Centro Guía EPJ - Zapopan en tu escritorio o teléfono.
        </p>
      )}
      <button
        type="button"
        onClick={onClose}
        className="mt-5 w-full rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#183B66] cursor-pointer"
      >
        Entendido
      </button>
    </div>
  </div>
);

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900"
    >
      <WifiOff className="h-3.5 w-3.5 text-amber-700" />
      Sin conexión a internet — trabajando con datos guardados localmente.
    </div>
  );
};
