import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { Toaster } from '@/components/ui/toaster';

const TITLES: Record<string, { title: string; subtitle: string }> = {
  '/dashboard': { title: 'Dashboard', subtitle: 'Real-time plastic waste intelligence' },
  '/collection': { title: 'New Collection', subtitle: 'Register a plastic waste drop-off' },
  '/analysis': { title: 'AI Analysis', subtitle: 'Classify plastic with computer vision' },
  '/decisions': { title: 'Decision Engine', subtitle: 'Rules-based routing recommendations' },
  '/traceability': { title: 'QR Traceability', subtitle: 'Track every batch end-to-end' },
  '/reports': { title: 'Reports', subtitle: 'Export PDF & Excel summaries' },
  '/analytics': { title: 'Analytics', subtitle: 'Trends, distributions & impact' },
};

export function AppLayout() {
  const { pathname } = useLocation();
  const meta =
    TITLES[pathname] ?? { title: 'PlasticTrace AI', subtitle: '' };

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <div className="hidden md:block">
        <Sidebar />
      </div>
      <div className="flex flex-1 flex-col overflow-hidden">
        <Topbar title={meta.title} subtitle={meta.subtitle} />
        <main className="flex-1 overflow-y-auto px-4 py-6 md:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
      <Toaster />
    </div>
  );
}
