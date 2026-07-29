import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  PackagePlus,
  ScanSearch,
  GitBranch,
  QrCode,
  FileText,
  BarChart3,
  LogOut,
  Leaf,
  ShieldCheck,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';

const nav = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/collection', label: 'Collection', icon: PackagePlus },
  { to: '/analysis', label: 'AI Analysis', icon: ScanSearch },
  { to: '/decisions', label: 'Decision Engine', icon: GitBranch },
  { to: '/traceability', label: 'QR Traceability', icon: QrCode },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
];

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  return (
    <aside className="flex h-full w-64 flex-col border-r border-border bg-card/60 backdrop-blur-xl">
      <div className="flex items-center gap-2.5 px-5 py-5">
        <div className="grid h-9 w-9 place-items-center rounded-xl eco-gradient text-white shadow-lg shadow-emerald-900/20">
          <Leaf className="h-5 w-5" />
        </div>
        <div className="leading-tight">
          <p className="text-sm font-extrabold tracking-tight">PlasticTrace</p>
          <p className="text-[11px] font-semibold text-emerald-600">AI Platform</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-2">
        {nav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all',
                isActive
                  ? 'bg-primary text-primary-foreground shadow-md shadow-emerald-900/10'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
              )
            }
          >
            <item.icon className="h-4.5 w-4.5 shrink-0" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-border p-3">
        <div className="mb-2 flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 dark:bg-emerald-950/40">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-xs font-semibold">{user?.email}</p>
            <p className="text-[10px] text-muted-foreground">Administrator</p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start text-muted-foreground hover:text-destructive"
          onClick={async () => {
            await signOut();
            navigate('/login');
          }}
        >
          <LogOut className="mr-2 h-4 w-4" />
          Sign out
        </Button>
      </div>
    </aside>
  );
}
