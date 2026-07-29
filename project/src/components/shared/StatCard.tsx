import { motion } from 'framer-motion';
import { type LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { useCountUp } from '@/hooks/useCountUp';

interface StatCardProps {
  label: string;
  value: number;
  suffix?: string;
  prefix?: string;
  icon: LucideIcon;
  accent?: 'emerald' | 'blue' | 'amber' | 'rose' | 'violet' | 'teal';
  hint?: string;
  delay?: number;
}

const ACCENTS: Record<NonNullable<StatCardProps['accent']>, string> = {
  emerald: 'from-emerald-500/15 to-emerald-600/5 text-emerald-600',
  blue: 'from-sky-500/15 to-sky-600/5 text-sky-600',
  amber: 'from-amber-500/15 to-amber-600/5 text-amber-600',
  rose: 'from-rose-500/15 to-rose-600/5 text-rose-600',
  violet: 'from-violet-500/15 to-violet-600/5 text-violet-600',
  teal: 'from-teal-500/15 to-teal-600/5 text-teal-600',
};

export function StatCard({
  label,
  value,
  suffix = '',
  prefix = '',
  icon: Icon,
  accent = 'emerald',
  hint,
  delay = 0,
}: StatCardProps) {
  const animated = useCountUp(value);
  const formatted =
    Math.abs(animated) >= 1000
      ? Math.round(animated).toLocaleString()
      : Math.round(animated * 100) / 100;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -4 }}
    >
      <Card className="relative overflow-hidden border-border/60 shadow-sm transition-shadow hover:shadow-md">
        <div
          className={cn(
            'pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br blur-2xl',
            ACCENTS[accent],
          )}
        />
        <CardContent className="relative p-5">
          <div className="flex items-start justify-between">
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {label}
              </p>
              <p className="mt-2 text-2xl font-extrabold tracking-tight">
                {prefix}
                {formatted}
                {suffix}
              </p>
              {hint && (
                <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p>
              )}
            </div>
            <div
              className={cn(
                'grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br',
                ACCENTS[accent],
              )}
            >
              <Icon className="h-5 w-5" />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
