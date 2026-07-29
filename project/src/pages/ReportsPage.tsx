import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  FileText,
  FileSpreadsheet,
  Download,
  Loader2,
  History,
  CheckCircle2,
} from 'lucide-react';
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PageLoader, EmptyState } from '@/components/shared/Feedback';
import { useToast } from '@/hooks/use-toast';
import {
  getAnalytics,
  listBatches,
  listCollections,
} from '@/services/dataService';
import { generatePdfReport, generateExcelReport } from '@/services/reportService';
import type { AnalyticsData, Batch, Collection } from '@/types';

export function ReportsPage() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<'pdf' | 'excel' | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    Promise.all([getAnalytics(), listBatches(200), listCollections(200)])
      .then(([a, b, c]) => {
        setAnalytics(a);
        setBatches(b);
        setCollections(c);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading || !analytics) return <PageLoader label="Preparing report data…" />;

  async function handlePdf() {
    setBusy('pdf');
    try {
      await generatePdfReport(collections, batches, analytics!);
      toast({ title: 'PDF generated', description: 'Your report has been downloaded.' });
    } catch (err) {
      toast({ title: 'PDF failed', description: err instanceof Error ? err.message : 'Error', variant: 'destructive' });
    } finally {
      setBusy(null);
    }
  }

  async function handleExcel() {
    setBusy('excel');
    try {
      await generateExcelReport(collections, batches, analytics!);
      toast({ title: 'Excel generated', description: 'Your report has been downloaded.' });
    } catch (err) {
      toast({ title: 'Excel failed', description: err instanceof Error ? err.message : 'Error', variant: 'destructive' });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="relative overflow-hidden">
            <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-gradient-to-br from-rose-500/15 to-rose-600/5 blur-2xl" />
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-rose-600" /> PDF Report
              </CardTitle>
              <CardDescription>Formatted summary with tables and stats</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <ul className="space-y-1.5 text-sm text-muted-foreground">
                <li>• Collection summary</li>
                <li>• Plastic type breakdown</li>
                <li>• Quality statistics</li>
                <li>• CO₂ savings & pavers produced</li>
              </ul>
              <Button onClick={handlePdf} disabled={busy !== null} className="w-full">
                {busy === 'pdf' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                Download PDF
              </Button>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}>
          <Card className="relative overflow-hidden">
            <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-gradient-to-br from-emerald-500/15 to-emerald-600/5 blur-2xl" />
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-emerald-600" /> Excel Report
              </CardTitle>
              <CardDescription>Multi-sheet workbook with raw data</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <ul className="space-y-1.5 text-sm text-muted-foreground">
                <li>• Summary sheet</li>
                <li>• Plastic types sheet</li>
                <li>• Quality stats sheet</li>
                <li>• Collections & batches sheets</li>
              </ul>
              <Button onClick={handleExcel} disabled={busy !== null} className="w-full">
                {busy === 'excel' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                Download Excel
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5 text-muted-foreground" /> Report Snapshot
          </CardTitle>
          <CardDescription>What's included in every export</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Snapshot label="Total Collected" value={`${analytics.totals.totalCollectedKg} kg`} />
            <Snapshot label="Accepted" value={String(analytics.totals.acceptedCount)} />
            <Snapshot label="Rejected" value={String(analytics.totals.rejectedCount)} />
            <Snapshot label="Pavers Produced" value={String(analytics.totals.paversProduced)} />
            <Snapshot label="CO₂ Saved" value={`${analytics.totals.co2SavedKg} kg`} />
            <Snapshot label="AI Accuracy" value={`${analytics.totals.aiAccuracy}%`} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Snapshot({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-border p-3">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="flex items-center gap-1.5 font-semibold">
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
        {value}
      </span>
    </div>
  );
}
