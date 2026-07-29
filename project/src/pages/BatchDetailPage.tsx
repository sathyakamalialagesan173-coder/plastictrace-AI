import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  QrCode,
  Download,
  CheckCircle2,
  Circle,
  XCircle,
  MapPin,
  User,
  Calendar,
  Scale,
  Layers,
  Gauge,
  ThumbsUp,
  ThumbsDown,
} from 'lucide-react';
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PageLoader, EmptyState } from '@/components/shared/Feedback';
import { getBatchByCode, updateBatchStatus } from '@/services/dataService';
import { useToast } from '@/hooks/use-toast';
import type { Batch, BatchStatus } from '@/types';
import { cn } from '@/lib/utils';

const TIMELINE: BatchStatus[] = ['collected', 'ai_analyzed', 'approved', 'manufacturing', 'completed'];

export function BatchDetailPage() {
  const { code } = useParams<{ code: string }>();
  const [batch, setBatch] = useState<Batch | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    if (!code) return;
    getBatchByCode(code)
      .then(setBatch)
      .finally(() => setLoading(false));
  }, [code]);

  async function advance(next: BatchStatus) {
    if (!batch) return;
    try {
      await updateBatchStatus(batch.id, next);
      const refreshed = await getBatchByCode(batch.batch_code);
      setBatch(refreshed);
      toast({ title: 'Status updated', description: `Batch now ${next}.` });
    } catch (err) {
      toast({ title: 'Update failed', description: err instanceof Error ? err.message : 'Error', variant: 'destructive' });
    }
  }

  if (loading) return <PageLoader label="Loading batch…" />;
  if (!batch) return <EmptyState icon={QrCode} title="Batch not found" />;

  const currentIdx = TIMELINE.indexOf(batch.status);
  const isRejected = batch.status === 'rejected';

  function downloadQr() {
    if (!batch?.qr_path) return;
    const a = document.createElement('a');
    a.href = batch.qr_path;
    a.download = `${batch.batch_code}-qr.png`;
    a.click();
  }

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link to="/traceability"><ArrowLeft className="mr-1 h-4 w-4" /> Back to batches</Link>
      </Button>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: QR + batch info */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <QrCode className="h-5 w-5 text-emerald-600" /> Batch
            </CardTitle>
            <CardDescription className="font-mono">{batch.batch_code}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid place-items-center rounded-xl border border-border bg-white p-4">
              {batch.qr_path ? (
                <img src={batch.qr_path} alt="QR" className="h-44 w-44" />
              ) : (
                <QrCode className="h-20 w-20 text-muted-foreground" />
              )}
            </div>
            <Button onClick={downloadQr} variant="outline" className="w-full">
              <Download className="mr-2 h-4 w-4" /> Download QR
            </Button>
            <div className="space-y-2 text-sm">
              <Row icon={User} label="Collector" value={batch.collection?.collector_name ?? '—'} />
              <Row icon={MapPin} label="Location" value={batch.collection?.location ?? '—'} />
              <Row icon={Scale} label="Weight" value={`${batch.collection?.weight_kg ?? 0} kg`} />
              <Row icon={Calendar} label="Collected" value={new Date(batch.collection?.collected_at ?? batch.created_at).toLocaleString()} />
            </div>
          </CardContent>
        </Card>

        {/* Right: AI + timeline */}
        <div className="space-y-6 lg:col-span-2">
          {batch.ai_result && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2"><Layers className="h-5 w-5 text-emerald-600" /> AI Result</span>
                  <Badge variant="outline" className={batch.ai_result.status === 'accepted' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' : 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'}>
                    {batch.ai_result.status === 'accepted' ? <ThumbsUp className="mr-1 h-3 w-3" /> : <ThumbsDown className="mr-1 h-3 w-3" />}
                    {batch.ai_result.status}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <Stat label="Plastic Type" value={batch.ai_result.plastic_type} icon={Layers} />
                  <Stat label="Confidence" value={`${batch.ai_result.confidence}%`} icon={Gauge} />
                  <Stat label="Quality Score" value={`${batch.ai_result.quality_score}/100`} icon={Gauge} />
                  <Stat label="Contamination" value={`${batch.ai_result.contamination_pct}%`} icon={Gauge} />
                  <Stat label="Moisture" value={`${batch.ai_result.moisture_pct}%`} icon={Gauge} />
                  <Stat label="Decision" value={batch.decision?.action ?? '—'} icon={CheckCircle2} />
                </div>
                <div className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm dark:bg-emerald-950/30">
                  {batch.ai_result.recommendation}
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Traceability Timeline</CardTitle>
              <CardDescription>Track this batch through every stage</CardDescription>
            </CardHeader>
            <CardContent>
              {isRejected ? (
                <div className="flex items-center gap-3 rounded-lg bg-rose-50 p-4 dark:bg-rose-950/30">
                  <XCircle className="h-6 w-6 text-rose-600" />
                  <div>
                    <p className="font-semibold text-rose-700 dark:text-rose-400">Batch rejected</p>
                    <p className="text-xs text-muted-foreground">{batch.decision?.reason}</p>
                  </div>
                </div>
              ) : (
                <div className="relative">
                  <div className="absolute left-4 top-2 bottom-2 w-0.5 bg-border" />
                  <div className="space-y-6">
                    {TIMELINE.map((stage, i) => {
                      const done = i <= currentIdx;
                      const Icon = done ? CheckCircle2 : Circle;
                      return (
                        <motion.div
                          key={stage}
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.08 }}
                          className="relative flex items-center gap-3 pl-0"
                        >
                          <div className={cn(
                            'z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 bg-background',
                            done ? 'border-emerald-500 text-emerald-600' : 'border-border text-muted-foreground',
                          )}>
                            <Icon className="h-4 w-4" />
                          </div>
                          <div className="flex flex-1 items-center justify-between">
                            <div>
                              <p className={cn('text-sm font-medium capitalize', done ? '' : 'text-muted-foreground')}>{stage.replace('_', ' ')}</p>
                            </div>
                            {i === currentIdx && i < TIMELINE.length - 1 && (
                              <Button size="sm" variant="outline" onClick={() => advance(TIMELINE[i + 1])}>
                                Advance to {TIMELINE[i + 1].replace('_', ' ')}
                              </Button>
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Row({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="flex items-center gap-2 text-muted-foreground"><Icon className="h-4 w-4" /> {label}</span>
      <span className="truncate font-medium">{value}</span>
    </div>
  );
}

function Stat({ label, value, icon: Icon }: { label: string; value: string; icon: React.ComponentType<{ className?: string }> }) {
  return (
    <div className="rounded-lg border border-border p-3">
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><Icon className="h-3.5 w-3.5" /> {label}</p>
      <p className="mt-1 text-sm font-semibold">{value}</p>
    </div>
  );
}
