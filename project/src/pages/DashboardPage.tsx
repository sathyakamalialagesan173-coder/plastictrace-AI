import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Package,
  CheckCircle2,
  XCircle,
  Grid3x3,
  Leaf,
  Target,
  Boxes,
  ArrowRight,
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { StatCard } from '@/components/shared/StatCard';
import { PageLoader, EmptyState } from '@/components/shared/Feedback';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { getDashboardStats, listBatches } from '@/services/dataService';
import type { Batch, DashboardStats } from '@/types';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
);

export function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getDashboardStats(), listBatches(8)])
      .then(([s, b]) => {
        setStats(s);
        setBatches(b);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading || !stats) return <PageLoader label="Loading dashboard…" />;

  // Build charts from loaded batches
  const monthlyMap = new Map<string, number>();
  const typeMap = new Map<string, number>();
  let accepted = 0;
  let rejected = 0;
  for (const b of batches) {
    const m = new Date(b.created_at).toLocaleString('en-US', { month: 'short' });
    const w = Number(b.collection?.weight_kg ?? 0);
    monthlyMap.set(m, (monthlyMap.get(m) ?? 0) + w);
    if (b.ai_result?.plastic_type) {
      typeMap.set(b.ai_result.plastic_type, (typeMap.get(b.ai_result.plastic_type) ?? 0) + 1);
    }
    if (b.ai_result?.status === 'accepted') accepted++;
    if (b.ai_result?.status === 'rejected') rejected++;
  }
  const months = Array.from(monthlyMap.keys());

  const monthlyChart = {
    labels: months.length ? months : ['—'],
    datasets: [
      {
        label: 'Collected (kg)',
        data: months.length ? Array.from(monthlyMap.values()) : [0],
        borderColor: 'hsl(160 84% 27%)',
        backgroundColor: 'hsl(160 84% 27% / 0.15)',
        fill: true,
        tension: 0.4,
        pointRadius: 4,
        pointBackgroundColor: 'hsl(160 84% 27%)',
      },
    ],
  };

  const typeChart = {
    labels: Array.from(typeMap.keys()),
    datasets: [
      {
        data: Array.from(typeMap.values()),
        backgroundColor: [
          'hsl(160 70% 35%)',
          'hsl(190 70% 45%)',
          'hsl(45 80% 55%)',
          'hsl(25 80% 55%)',
          'hsl(340 65% 55%)',
          'hsl(260 50% 55%)',
        ],
        borderWidth: 0,
      },
    ],
  };

  const arChart = {
    labels: ['Accepted', 'Rejected'],
    datasets: [
      {
        label: 'Batches',
        data: [accepted, rejected],
        backgroundColor: ['hsl(160 70% 40%)', 'hsl(0 70% 55%)'],
        borderRadius: 8,
        barThickness: 48,
      },
    ],
  };

  const chartOpts = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
  };

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6"
      >
        <StatCard label="Total Collected" value={stats.totalCollectedKg} suffix=" kg" icon={Package} accent="emerald" delay={0} />
        <StatCard label="Accepted" value={stats.acceptedCount} icon={CheckCircle2} accent="teal" delay={0.05} />
        <StatCard label="Rejected" value={stats.rejectedCount} icon={XCircle} accent="rose" delay={0.1} />
        <StatCard label="Pavers Produced" value={stats.paversProduced} icon={Grid3x3} accent="blue" delay={0.15} />
        <StatCard label="CO₂ Saved" value={stats.co2SavedKg} suffix=" kg" icon={Leaf} accent="emerald" delay={0.2} />
        <StatCard label="AI Accuracy" value={stats.aiAccuracy} suffix="%" icon={Target} accent="amber" delay={0.25} />
      </motion.div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Monthly Collection</CardTitle>
            <CardDescription>Plastic collected over time (kg)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <Line data={monthlyChart} options={chartOpts} />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Plastic Types</CardTitle>
            <CardDescription>Distribution by AI classification</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              {typeMap.size ? (
                <Doughnut data={typeChart} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }} />
              ) : (
                <EmptyState icon={Boxes} title="No classifications yet" />
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Accepted vs Rejected</CardTitle>
            <CardDescription>Batch outcomes</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-56">
              <Bar data={arChart} options={chartOpts} />
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Recent Collections</CardTitle>
              <CardDescription>Latest registered batches</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/traceability">
                View all <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {batches.length === 0 ? (
              <EmptyState icon={Package} title="No collections yet" description="Register your first plastic drop-off." />
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Batch</TableHead>
                      <TableHead>Collector</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Weight</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {batches.map((b) => (
                      <TableRow key={b.id}>
                        <TableCell className="font-mono text-xs">{b.batch_code}</TableCell>
                        <TableCell className="truncate">{b.collection?.collector_name ?? '—'}</TableCell>
                        <TableCell>{b.ai_result?.plastic_type ?? 'Pending'}</TableCell>
                        <TableCell className="text-right">{b.collection?.weight_kg ?? 0} kg</TableCell>
                        <TableCell>
                          <StatusBadge status={b.status} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    collected: { label: 'Collected', cls: 'bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300' },
    ai_analyzed: { label: 'Analyzed', cls: 'bg-violet-100 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300' },
    approved: { label: 'Approved', cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' },
    manufacturing: { label: 'Manufacturing', cls: 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300' },
    completed: { label: 'Completed', cls: 'bg-emerald-600 text-white' },
    rejected: { label: 'Rejected', cls: 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300' },
  };
  const s = map[status] ?? { label: status, cls: 'bg-muted text-muted-foreground' };
  return <Badge variant="outline" className={s.cls}>{s.label}</Badge>;
}
