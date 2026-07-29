import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Leaf,
  Mail,
  Lock,
  LogIn,
  UserPlus,
  Loader2,
  ShieldCheck,
  QrCode,
  BarChart3,
  ScanSearch,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';

export function LoginPage() {
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('admin@plastictrace.ai');
  const [password, setPassword] = useState('plastictrace');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === 'signin') {
        await signIn(email, password);
        toast({ title: 'Welcome back', description: 'Signed in successfully.' });
        navigate('/dashboard');
      } else {
        await signUp(email, password);
        toast({
          title: 'Account created',
          description: 'You can now sign in with your credentials.',
        });
        setMode('signin');
      }
    } catch (err) {
      toast({
        title: mode === 'signin' ? 'Sign in failed' : 'Sign up failed',
        description: err instanceof Error ? err.message : 'Unknown error',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden overflow-hidden eco-gradient lg:block">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute -left-10 top-10 h-72 w-72 rounded-full bg-white/30 blur-3xl" />
          <div className="absolute bottom-10 right-0 h-80 w-80 rounded-full bg-emerald-300/40 blur-3xl" />
        </div>
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-white/15 backdrop-blur">
              <Leaf className="h-6 w-6" />
            </div>
            <div>
              <p className="text-lg font-extrabold tracking-tight">PlasticTrace AI</p>
              <p className="text-xs text-emerald-100">Smart Plastic Waste Management</p>
            </div>
          </div>

          <div className="space-y-6">
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-4xl font-extrabold leading-tight text-balance"
            >
              From collection to paver — trace every kilogram of plastic.
            </motion.h2>
            <p className="max-w-md text-emerald-100">
              AI classification, QR traceability, quality scoring and impact
              analytics in one platform built for a circular economy.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-4">
              {[
                { icon: ScanSearch, label: 'AI Classification' },
                { icon: QrCode, label: 'QR Traceability' },
                { icon: ShieldCheck, label: 'Quality Scoring' },
                { icon: BarChart3, label: 'Impact Analytics' },
              ].map((f) => (
                <div
                  key={f.label}
                  className="flex items-center gap-2.5 rounded-xl bg-white/10 px-3 py-2.5 backdrop-blur"
                >
                  <f.icon className="h-4 w-4" />
                  <span className="text-sm font-medium">{f.label}</span>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-emerald-200/80">
            © {new Date().getFullYear()} PlasticTrace AI — Built for a sustainable future.
          </p>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center bg-background p-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-sm"
        >
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="grid h-10 w-10 place-items-center rounded-xl eco-gradient text-white">
              <Leaf className="h-5 w-5" />
            </div>
            <p className="text-lg font-extrabold">PlasticTrace AI</p>
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight">
            {mode === 'signin' ? 'Admin sign in' : 'Create admin account'}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {mode === 'signin'
              ? 'Access your plastic waste intelligence dashboard.'
              : 'Set up your administrator credentials to begin.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9"
                  placeholder="you@example.com"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <Button type="submit" disabled={loading} className="w-full">
              {loading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : mode === 'signin' ? (
                <LogIn className="mr-2 h-4 w-4" />
              ) : (
                <UserPlus className="mr-2 h-4 w-4" />
              )}
              {mode === 'signin' ? 'Sign in' : 'Create account'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {mode === 'signin' ? "Don't have an account? " : 'Already registered? '}
            <button
              onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
              className="font-semibold text-emerald-600 hover:underline"
            >
              {mode === 'signin' ? 'Create one' : 'Sign in'}
            </button>
          </p>

          <div className="mt-6 rounded-lg border border-dashed border-emerald-200 bg-emerald-50/50 p-3 text-center dark:border-emerald-900 dark:bg-emerald-950/30">
            <p className="text-xs text-muted-foreground">
              Demo credentials are pre-filled — just press sign in.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
