import React, { useState } from 'react';
import {
  Anchor,
  ClipboardCheck,
  Compass,
  FolderOpen,
  LogOut,
  Menu,
  Settings,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ModuleId } from '../types';
import { EpjEmblem } from './EpjEmblem';
import { OfflineIndicator, PWAInstallButton } from './PWAInstallButton';

interface LayoutProps {
  activeModule: ModuleId;
  onSelectModule: (mod: ModuleId) => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: ModuleId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: Compass },
  { id: 'miembros', label: 'Miembros', icon: Users },
  { id: 'encuentros', label: 'Encuentros', icon: Anchor },
  { id: 'finanzas', label: 'Finanzas', icon: Wallet },
  { id: 'asistencia', label: 'Asistencia', icon: ClipboardCheck },
  { id: 'archivos', label: 'Archivos', icon: FolderOpen },
  { id: 'configuracion', label: 'Configuración', icon: Settings },
];

export const Layout: React.FC<LayoutProps> = ({ activeModule, onSelectModule, children }) => {
  const { currentUser, currentVocalia, toasts, dismissToast, logout } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeNav = NAV_ITEMS.find((item) => item.id === activeModule) ?? NAV_ITEMS[0];

  const handleNav = (id: ModuleId) => {
    onSelectModule(id);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0F294A] text-white">
      {/* Brand Lockup with Official EPJ Zapopan Logo */}
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-5">
        <div className="flex items-center gap-3 min-w-0">
          <EpjEmblem className="h-10 w-10" />
          <div className="min-w-0">
            <div className="truncate font-display text-sm font-semibold tracking-tight text-white">
              Centro Guía EPJ
            </div>
            <div className="truncate text-xs text-slate-300">Zapopan</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="rounded-md p-1.5 text-slate-300 hover:bg-white/10 hover:text-white lg:hidden cursor-pointer"
          aria-label="Cerrar menú"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary Navigation */}
      <nav aria-label="Módulos principales" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = item.id === activeModule;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-white/12 text-white'
                  : 'text-slate-300 hover:bg-white/6 hover:text-white'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#D4AF37]' : 'text-slate-400'}`}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Authenticated Vocalía Account & Logout */}
      <div className="space-y-3 border-t border-white/10 p-4">
        <div className="min-w-0">
          <div className="truncate text-sm font-medium text-white">
            {currentUser.nombre} {currentUser.apellidos.split(' ')[0]}
          </div>
          <div className="mt-0.5 truncate text-xs text-[#D4AF37]">
            {currentUser.cargo_vocalia} · {currentVocalia.nombre}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            logout();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/8 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-white/15 whitespace-nowrap cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5 text-slate-300" />
          Cambiar usuario / Salir
        </button>

        <PWAInstallButton variant="sidebar" />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-50 w-72 max-w-[85vw]">{sidebarContent}</aside>
        </div>
      )}

      {/* Workspace Main Column */}
      <div className="flex min-h-screen flex-1 flex-col lg:pl-64">
        {/* Contextual Top Bar */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-[#0F294A] lg:hidden cursor-pointer"
              aria-label="Abrir navegación"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-500 whitespace-nowrap">
                Centro Guía EPJ - Zapopan
              </span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                /
              </span>
              <span className="truncate font-display font-semibold text-[#0F294A]">
                {activeNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-600 shrink-0">
            <span className="hidden md:inline whitespace-nowrap">
              {currentUser.nombre} {currentUser.apellidos.split(' ')[0]}
            </span>
            <span className="hidden md:inline text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="font-medium text-[#0F294A] whitespace-nowrap">
              {currentUser.cargo_vocalia} · {currentVocalia.nombre}
            </span>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${
                toast.tone === 'error'
                  ? 'border-rose-200 bg-rose-50 text-rose-900'
                  : toast.tone === 'info'
                    ? 'border-slate-200 bg-white text-slate-900 shadow-sm'
                    : 'border-[#0F294A]/15 bg-[#0F294A] text-white'
              }`}
            >
              <span>{toast.text}</span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="opacity-70 hover:opacity-100 cursor-pointer"
                aria-label="Cerrar notificación"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
};
