import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  GitBranch,
  CheckCircle2,
  XCircle,
  Grid3x3,
  Recycle,
  Route,
  Ban,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PageLoader, EmptyState } from '@/components/shared/Feedback';
import { listBatches } from '@/services/dataService';
import type { Batch, DecisionAction } from '@/types';
import { cn } from '@/lib/utils';

const ACTION_META: Record<DecisionAction, { label: string; icon: React.ComponentType<{ className?: string }>; cls: string }> = {
  paver: { label: 'Paver Manufacturing', icon: Grid3x3, cls: 'from-emerald-500/15 to-emerald-600/5 text-emerald-600' },
  recycling: { label: 'Recycling Stream', icon: Recycle, cls: 'from-sky-500/15 to-sky-600/5 text-sky-600' },
  road_mix: { label: 'Road Mix Additive', icon: Route, cls: 'from-amber-500/15 to-amber-600/5 text-amber-600' },
  none: { label: 'Rejected', icon: Ban, cls: 'from-rose-500/15 to-rose-600/5 text-rose-600' },
};

const RULES = [
  { cond: 'HDPE + contamination < 5% + quality > 80', out: 'Paver Manufacturing', color: 'emerald' },
  { cond: 'PET detected', out: 'Recycling', color: 'sky' },
  { cond: 'LDPE detected', out: 'Road Mix', color: 'amber' },
  { cond: 'Mixed Plastic', out: 'Reject', color: 'rose' },
  { cond: 'Quality < 60', out: 'Reject', color: 'rose' },
];

export function DecisionsPage() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listBatches(50)
      .then(setBatches)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader label="Loading decisions…" />;

  const decided = batches.filter((b) => b.decision);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GitBranch className="h-5 w-5 text-emerald-600" />
            Rules Engine
          </CardTitle>
          <CardDescription>Routing rules applied to every AI-classified batch</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {RULES.map((r, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="rounded-xl border border-border bg-card p-4"
              >
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">If</p>
                <p className="mt-1 text-sm font-medium">{r.cond}</p>
                <div className="mt-3 flex items-center gap-2">
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                  <Badge
                    variant="outline"
                    className={cn(
                      'border-transparent',
                      r.color === 'emerald' && 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
                      r.color === 'sky' && 'bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300',
                      r.color === 'amber' && 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
                      r.color === 'rose' && 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300',
                    )}
                  >
                    {r.out}
                  </Badge>
                </div>
              </motion.div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div>
        <h2 className="mb-3 text-sm font-semibold text-muted-foreground">Recent Decisions</h2>
        {decided.length === 0 ? (
          <EmptyState icon={GitBranch} title="No decisions yet" description="Run AI analysis on a batch to generate a decision." />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {decided.map((b, i) => {
              const meta = ACTION_META[b.decision!.action];
              const Icon = meta.icon;
              return (
                <motion.div
                  key={b.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <Card className="relative overflow-hidden">
                    <div className={cn('pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br blur-2xl', meta.cls)} />
                    <CardContent className="relative p-5">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-mono text-xs font-semibold">{b.batch_code}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">{b.ai_result?.plastic_type} · Q{b.ai_result?.quality_score}</p>
                        </div>
                        <div className={cn('grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br', meta.cls)}>
                          <Icon className="h-5 w-5" />
                        </div>
                      </div>
                      <div className="mt-4 flex items-center gap-2">
                        {b.decision!.decision === 'accepted' ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <XCircle className="h-4 w-4 text-rose-600" />
                        )}
                        <span className="text-sm font-semibold">{meta.label}</span>
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">{b.decision!.reason}</p>
                      <Button asChild variant="ghost" size="sm" className="mt-3 -ml-2">
                        <Link to={`/batch/${b.batch_code}`}>
                          View batch <ArrowRight className="ml-1 h-3 w-3" />
                        </Link>
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
