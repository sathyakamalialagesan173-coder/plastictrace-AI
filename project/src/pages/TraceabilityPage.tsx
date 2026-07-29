import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { QrCode, Search, Filter, ChevronLeft, ChevronRight, Package } from 'lucide-react';
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { PageLoader, EmptyState } from '@/components/shared/Feedback';
import { listBatches } from '@/services/dataService';
import type { Batch, BatchStatus } from '@/types';
import { BATCH_STATUSES } from '@/types';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 9;

const STATUS_LABEL: Record<BatchStatus, string> = {
  collected: 'Collected',
  ai_analyzed: 'Analyzed',
  approved: 'Approved',
  manufacturing: 'Manufacturing',
  completed: 'Completed',
  rejected: 'Rejected',
};

export function TraceabilityPage() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<string>('all');
  const [page, setPage] = useState(1);

  useEffect(() => {
    listBatches(200)
      .then(setBatches)
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    return batches.filter((b) => {
      const q = query.toLowerCase();
      const matchesQuery =
        !q ||
        b.batch_code.toLowerCase().includes(q) ||
        b.collection?.collector_name?.toLowerCase().includes(q) ||
        b.collection?.location?.toLowerCase().includes(q) ||
        b.ai_result?.plastic_type?.toLowerCase().includes(q);
      const matchesStatus = status === 'all' || b.status === status;
      return matchesQuery && matchesStatus;
    });
  }, [batches, query, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const pageItems = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  if (loading) return <PageLoader label="Loading batches…" />;

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => { setQuery(e.target.value); setPage(1); }}
              placeholder="Search batch code, collector, location, type…"
              className="pl-9"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1); }}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {BATCH_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>{STATUS_LABEL[s]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {pageItems.length === 0 ? (
        <EmptyState icon={Package} title="No batches found" description="Try adjusting your search or filters." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pageItems.map((b, i) => (
            <motion.div
              key={b.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <Link to={`/batch/${b.batch_code}`}>
                <Card className="group h-full overflow-hidden transition-all hover:-translate-y-1 hover:shadow-lg">
                  <CardContent className="flex gap-4 p-4">
                    <div className="grid h-24 w-24 shrink-0 place-items-center rounded-xl border border-border bg-white p-1.5">
                      {b.qr_path ? (
                        <img src={b.qr_path} alt="QR" className="h-full w-full object-contain" />
                      ) : (
                        <QrCode className="h-8 w-8 text-muted-foreground" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-xs font-semibold">{b.batch_code}</p>
                      <p className="mt-1 truncate text-xs text-muted-foreground">
                        {b.collection?.collector_name} · {b.collection?.weight_kg} kg
                      </p>
                      <p className="mt-1 truncate text-xs text-muted-foreground">
                        {b.collection?.location}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {b.ai_result?.plastic_type && (
                          <Badge variant="outline" className="text-[10px]">{b.ai_result.plastic_type}</Badge>
                        )}
                        <StatusBadge status={b.status} />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>
          ))}
        </div>
      )}

      {filtered.length > PAGE_SIZE && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            Showing {(current - 1) * PAGE_SIZE + 1}–{Math.min(current * PAGE_SIZE, filtered.length)} of {filtered.length}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="icon" disabled={current <= 1} onClick={() => setPage(current - 1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" disabled={current >= totalPages} onClick={() => setPage(current + 1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: BatchStatus }) {
  const map: Record<BatchStatus, string> = {
    collected: 'bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300',
    ai_analyzed: 'bg-violet-100 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300',
    approved: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
    manufacturing: 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
    completed: 'bg-emerald-600 text-white',
    rejected: 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300',
  };
  return (
    <Badge variant="outline" className={cn('text-[10px]', map[status])}>
      {STATUS_LABEL[status]}
    </Badge>
  );
}
