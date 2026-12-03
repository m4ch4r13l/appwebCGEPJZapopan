import { useState } from 'react';
import { Layout } from './components/Layout';
import { AppProvider, useApp } from './context/AppContext';
import type { ModuleId } from './types';
import { ArchivosView } from './views/ArchivosView';
import { AsistenciaView } from './views/AsistenciaView';
import { ConfiguracionView } from './views/ConfiguracionView';
import { DashboardView } from './views/DashboardView';
import { EncuentrosView } from './views/EncuentrosView';
import { FinanzasView } from './views/FinanzasView';
import { LoginView } from './views/LoginView';
import { MiembrosView } from './views/MiembrosView';

function WorkspaceRouter() {
  const { isAuthenticated } = useApp();
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [targetFolderId, setTargetFolderId] = useState<string | undefined>(undefined);
  const [targetEncuentroId, setTargetEncuentroId] = useState<number | undefined>(undefined);

  if (!isAuthenticated) {
    return <LoginView />;
  }

  const handleNavigate = (
    mod: ModuleId,
    options?: { folderId?: string; encuentroId?: number }
  ) => {
    setTargetFolderId(options?.folderId);
    setTargetEncuentroId(options?.encuentroId);
    setActiveModule(mod);
  };

  return (
    <Layout activeModule={activeModule} onSelectModule={(mod) => handleNavigate(mod)}>
      {activeModule === 'dashboard' && <DashboardView onNavigate={handleNavigate} />}
      {activeModule === 'miembros' && <MiembrosView />}
      {activeModule === 'encuentros' && (
        <EncuentrosView
          initialEncuentroId={targetEncuentroId}
          onOpenDriveFolder={(folderId) => handleNavigate('archivos', { folderId })}
        />
      )}
      {activeModule === 'finanzas' && <FinanzasView />}
      {activeModule === 'asistencia' && <AsistenciaView />}
      {activeModule === 'archivos' && <ArchivosView initialFolderId={targetFolderId} />}
      {activeModule === 'configuracion' && <ConfiguracionView />}
    </Layout>
  );
}

export default function App() {
  return (
    <AppProvider>
      <WorkspaceRouter />
    </AppProvider>
  );
}
