import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  TrendingUp,
  PieChart,
  Gauge,
  GitBranch,
  Leaf,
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
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card';
import { PageLoader, EmptyState } from '@/components/shared/Feedback';
import { StatCard } from '@/components/shared/StatCard';
import { getAnalytics } from '@/services/dataService';
import type { AnalyticsData } from '@/types';

ChartJS.register(
  CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement,
  Title, Tooltip, Legend, Filler,
);

const baseOpts = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false } },
};

export function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAnalytics().then(setData).finally(() => setLoading(false));
  }, []);

  if (loading || !data) return <PageLoader label="Crunching analytics…" />;

  const monthlyChart = {
    labels: data.monthly.map((m) => m.month),
    datasets: [
      {
        label: 'Collected (kg)',
        data: data.monthly.map((m) => m.collected),
        borderColor: 'hsl(160 84% 27%)',
        backgroundColor: 'hsl(160 84% 27% / 0.15)',
        fill: true, tension: 0.4,
      },
      {
        label: 'Accepted (kg)',
        data: data.monthly.map((m) => m.accepted),
        borderColor: 'hsl(190 70% 45%)',
        backgroundColor: 'hsl(190 70% 45% / 0.1)',
        fill: true, tension: 0.4,
      },
    ],
  };

  const typeChart = {
    labels: data.plasticTypes.map((p) => p.type),
    datasets: [{
      data: data.plasticTypes.map((p) => p.count),
      backgroundColor: ['hsl(160 70% 35%)', 'hsl(190 70% 45%)', 'hsl(45 80% 55%)', 'hsl(25 80% 55%)', 'hsl(340 65% 55%)', 'hsl(260 50% 55%)'],
      borderWidth: 0,
    }],
  };

  const qualityChart = {
    labels: data.qualityBuckets.map((q) => q.bucket),
    datasets: [{
      label: 'Batches',
      data: data.qualityBuckets.map((q) => q.count),
      backgroundColor: ['hsl(0 70% 55%)', 'hsl(25 80% 55%)', 'hsl(45 80% 55%)', 'hsl(160 70% 40%)'],
      borderRadius: 8,
    }],
  };

  const decisionChart = {
    labels: data.decisions.map((d) => d.action),
    datasets: [{
      data: data.decisions.map((d) => d.count),
      backgroundColor: ['hsl(160 70% 40%)', 'hsl(190 70% 45%)', 'hsl(45 80% 55%)', 'hsl(0 70% 55%)'],
      borderRadius: 8,
    }],
  };

  const co2Chart = {
    labels: data.co2Trend.map((m) => m.month),
    datasets: [{
      label: 'CO₂ Saved (kg)',
      data: data.co2Trend.map((m) => m.collected),
      borderColor: 'hsl(160 84% 27%)',
      backgroundColor: 'hsl(160 84% 27% / 0.15)',
      fill: true, tension: 0.4,
    }],
  };

  const hasData = data.monthly.length > 0 || data.plasticTypes.length > 0;

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <StatCard label="Total Collected" value={data.totals.totalCollectedKg} suffix=" kg" icon={TrendingUp} accent="emerald" />
        <StatCard label="Batches" value={data.totals.totalBatches} icon={GitBranch} accent="blue" delay={0.05} />
        <StatCard label="Pavers" value={data.totals.paversProduced} icon={Gauge} accent="teal" delay={0.1} />
        <StatCard label="CO₂ Saved" value={data.totals.co2SavedKg} suffix=" kg" icon={Leaf} accent="amber" delay={0.15} />
      </motion.div>

      {!hasData ? (
        <EmptyState icon={PieChart} title="No analytics yet" description="Run AI analysis on batches to populate charts." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <ChartCard icon={TrendingUp} title="Collection Trend" description="Collected vs accepted over time">
            <Line data={monthlyChart} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }} />
          </ChartCard>
          <ChartCard icon={PieChart} title="Plastic Distribution" description="By AI classification">
            <Doughnut data={typeChart} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }} />
          </ChartCard>
          <ChartCard icon={Gauge} title="Quality Distribution" description="Batches by quality bucket">
            <Bar data={qualityChart} options={baseOpts} />
          </ChartCard>
          <ChartCard icon={GitBranch} title="Decision Distribution" description="Routing outcomes">
            <Bar data={decisionChart} options={baseOpts} />
          </ChartCard>
          <ChartCard icon={Leaf} title="CO₂ Savings Trend" description="Estimated CO₂ saved over time">
            <Line data={co2Chart} options={baseOpts} />
          </ChartCard>
          <ChartCard icon={TrendingUp} title="Accepted vs Rejected" description="Monthly breakdown">
            <Bar
              data={{
                labels: data.monthly.map((m) => m.month),
                datasets: [
                  { label: 'Accepted (kg)', data: data.monthly.map((m) => m.accepted), backgroundColor: 'hsl(160 70% 40%)', borderRadius: 6 },
                  { label: 'Rejected (kg)', data: data.monthly.map((m) => m.rejected), backgroundColor: 'hsl(0 70% 55%)', borderRadius: 6 },
                ],
              }}
              options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }}
            />
          </ChartCard>
        </div>
      )}
    </div>
  );
}

function ChartCard({
  icon: Icon, title, description, children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string; description: string; children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <Icon className="h-4 w-4 text-emerald-600" /> {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-64">{children}</div>
      </CardContent>
    </Card>
  );
}
