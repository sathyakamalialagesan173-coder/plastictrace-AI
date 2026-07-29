import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ScanSearch,
  Loader2,
  Sparkles,
  CheckCircle2,
  XCircle,
  Thermometer,
  Droplets,
  Gauge,
  Layers,
  ArrowRight,
  Lightbulb,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card';
import { PageLoader, EmptyState } from '@/components/shared/Feedback';
import { useToast } from '@/hooks/use-toast';
import { analyzeBatch, listBatches } from '@/services/dataService';
import type { Batch } from '@/types';
import { cn } from '@/lib/utils';

export function AnalysisPage() {
  const [params] = useSearchParams();
  const targetBatchId = params.get('batch');
  const [batches, setBatches] = useState<Batch[]>([]);
  const [selected, setSelected] = useState<Batch | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    listBatches(50)
      .then((b) => {
        setBatches(b);
        if (targetBatchId) {
          const match = b.find((x) => x.id === targetBatchId);
          if (match) setSelected(match);
        }
      })
      .finally(() => setLoading(false));
  }, [targetBatchId]);

  async function runAnalysis(batch: Batch) {
    setAnalyzing(true);
    try {
      await analyzeBatch(batch.id, batch.collection?.image_path ?? null);
      toast({ title: 'Analysis complete', description: 'AI classification saved.' });
      const refreshed = await listBatches(50);
      setBatches(refreshed);
      const updated = refreshed.find((b) => b.id === batch.id) ?? null;
      setSelected(updated);
    } catch (err) {
      toast({
        title: 'Analysis failed',
        description: err instanceof Error ? err.message : 'Unknown error',
        variant: 'destructive',
      });
    } finally {
      setAnalyzing(false);
    }
  }

  if (loading) return <PageLoader label="Loading batches…" />;

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Batch list */}
      <div className="lg:col-span-2">
        <Card className="h-full">
          <CardHeader>
            <CardTitle>Pending Batches</CardTitle>
            <CardDescription>Select a batch to analyze</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {batches.length === 0 ? (
              <EmptyState icon={ScanSearch} title="No batches yet" description="Create one from the Collection page." />
            ) : (
              batches.map((b) => (
                <button
                  key={b.id}
                  onClick={() => setSelected(b)}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-lg border p-3 text-left transition-all hover:bg-accent/50',
                    selected?.id === b.id && 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30',
                  )}
                >
                  <div className="min-w-0">
                    <p className="truncate font-mono text-xs font-semibold">{b.batch_code}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {b.collection?.collector_name} · {b.collection?.weight_kg} kg
                    </p>
                  </div>
                  {b.ai_result ? (
                    <Badge variant="outline" className="bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                      Done
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                      Pending
                    </Badge>
                  )}
                </button>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Analysis panel */}
      <div className="lg:col-span-3">
        {!selected ? (
          <Card>
            <CardContent className="py-16">
              <EmptyState icon={ScanSearch} title="Select a batch" description="Choose a batch from the list to run AI analysis." />
            </CardContent>
          </Card>
        ) : (
          <AnalysisPanel
            batch={selected}
            analyzing={analyzing}
            onAnalyze={() => runAnalysis(selected)}
          />
        )}
      </div>
    </div>
  );
}

function AnalysisPanel({
  batch, analyzing, onAnalyze,
}: {
  batch: Batch; analyzing: boolean; onAnalyze: () => void;
}) {
  const ai = batch.ai_result;
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <ScanSearch className="h-5 w-5 text-emerald-600" />
              {batch.batch_code}
            </span>
            {ai && (
              <Badge
                variant="outline"
                className={ai.status === 'accepted'
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'}
              >
                {ai.status === 'accepted' ? <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> : <XCircle className="mr-1 h-3.5 w-3.5" />}
                {ai.status === 'accepted' ? 'Accepted' : 'Rejected'}
              </Badge>
            )}
          </CardTitle>
          <CardDescription>
            {batch.collection?.collector_name} · {batch.collection?.location} · {batch.collection?.weight_kg} kg
          </CardDescription>
        </CardHeader>
        <CardContent>
          {batch.collection?.image_path ? (
            <div className="relative overflow-hidden rounded-xl border border-border">
              <img src={batch.collection.image_path} alt="Plastic" className="h-56 w-full object-cover" />
              {analyzing && (
                <div className="absolute inset-0 grid place-items-center bg-black/40 backdrop-blur-sm">
                  <div className="flex flex-col items-center gap-3 text-white">
                    <Loader2 className="h-8 w-8 animate-spin" />
                    <p className="text-sm font-medium">Running AI classification…</p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="grid h-56 place-items-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
              No image attached
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={onAnalyze} disabled={analyzing}>
              {analyzing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
              {ai ? 'Re-run Analysis' : 'Run AI Analysis'}
            </Button>
            {ai && (
              <Button asChild variant="outline">
                <Link to="/decisions">
                  View Decision <ArrowRight className="ml-1 h-3.5 w-3.5" />
                </Link>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <AnimatePresence>
        {ai && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid gap-4 sm:grid-cols-2"
          >
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Classification</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Metric icon={Layers} label="Plastic Type" value={ai.plastic_type} />
                <MetricBar icon={Gauge} label="Confidence" value={ai.confidence} suffix="%" />
                <MetricBar icon={Thermometer} label="Contamination" value={ai.contamination_pct} suffix="%" invert />
                <MetricBar icon={Droplets} label="Moisture" value={ai.moisture_pct} suffix="%" invert />
                <MetricBar icon={Gauge} label="Quality Score" value={ai.quality_score} suffix="/100" />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Recommendation</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-start gap-2 rounded-lg bg-emerald-50 p-3 dark:bg-emerald-950/30">
                  <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <p className="text-sm">{ai.recommendation}</p>
                </div>
                {batch.decision && (
                  <div className="rounded-lg border border-border p-3 text-sm">
                    <p className="font-semibold">
                      Decision: <span className={batch.decision.decision === 'accepted' ? 'text-emerald-600' : 'text-rose-600'}>{batch.decision.decision}</span>
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">{batch.decision.reason}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Metric({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="flex items-center gap-2 text-sm text-muted-foreground">
        <Icon className="h-4 w-4" /> {label}
      </span>
      <span className="text-sm font-semibold">{value}</span>
    </div>
  );
}

function MetricBar({
  icon: Icon, label, value, suffix = '', invert = false,
}: {
  icon: React.ComponentType<{ className?: string }>; label: string; value: number; suffix?: string; invert?: boolean;
}) {
  const good = invert ? value <= 25 : value >= 60;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="flex items-center gap-2 text-muted-foreground">
          <Icon className="h-4 w-4" /> {label}
        </span>
        <span className="font-semibold">{value}{suffix}</span>
      </div>
      <Progress value={value} className={cn('h-2', good ? '[&>div]:bg-emerald-500' : '[&>div]:bg-amber-500')} />
    </div>
  );
}
