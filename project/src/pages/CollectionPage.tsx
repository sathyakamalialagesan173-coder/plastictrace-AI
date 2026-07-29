import { useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload,
  ImagePlus,
  Loader2,
  PackagePlus,
  MapPin,
  User,
  Scale,
  Calendar,
  Sparkles,
  X,
  CheckCircle2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { createCollection, createBatch } from '@/services/dataService';
import { cn } from '@/lib/utils';

export function CollectionPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const fileInput = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    collector_name: '',
    location: '',
    weight_kg: '',
    collected_at: new Date().toISOString().slice(0, 16),
    notes: '',
  });
  const [image, setImage] = useState<string | null>(null);
  const [imageName, setImageName] = useState('');
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function handleFile(file: File) {
    if (!file.type.startsWith('image/')) {
      toast({ title: 'Invalid file', description: 'Please upload an image.', variant: 'destructive' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImage(reader.result as string);
      setImageName(file.name);
    };
    reader.readAsDataURL(file);
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!image) {
      toast({ title: 'Image required', description: 'Upload a plastic photo to analyze.', variant: 'destructive' });
      return;
    }
    setSubmitting(true);
    try {
      const collection = await createCollection({
        collector_name: form.collector_name,
        location: form.location,
        weight_kg: Number(form.weight_kg),
        collected_at: new Date(form.collected_at).toISOString(),
        image_path: image,
        notes: form.notes || undefined,
      });
      const { batch } = await createBatch(collection.id);
      toast({
        title: 'Batch created',
        description: `Batch ${batch.batch_code} ready for AI analysis.`,
      });
      navigate(`/analysis?batch=${batch.id}`);
    } catch (err) {
      toast({
        title: 'Failed to create batch',
        description: err instanceof Error ? err.message : 'Unknown error',
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="lg:col-span-3"
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PackagePlus className="h-5 w-5 text-emerald-600" />
              Collection Details
            </CardTitle>
            <CardDescription>
              Register a plastic waste drop-off. A batch ID and QR code are generated on save.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="collector">Collector Name</Label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="collector" required
                      value={form.collector_name}
                      onChange={(e) => setForm({ ...form, collector_name: e.target.value })}
                      className="pl-9" placeholder="Jane Collector"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="location">Location</Label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="location" required
                      value={form.location}
                      onChange={(e) => setForm({ ...form, location: e.target.value })}
                      className="pl-9" placeholder="Sector 14, Delhi"
                    />
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="weight">Plastic Weight (kg)</Label>
                  <div className="relative">
                    <Scale className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="weight" required type="number" step="0.1" min="0"
                      value={form.weight_kg}
                      onChange={(e) => setForm({ ...form, weight_kg: e.target.value })}
                      className="pl-9" placeholder="12.5"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="date">Collection Date</Label>
                  <div className="relative">
                    <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="date" required type="datetime-local"
                      value={form.collected_at}
                      onChange={(e) => setForm({ ...form, collected_at: e.target.value })}
                      className="pl-9"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes (optional)</Label>
                <Textarea
                  id="notes"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Any observations about this collection…"
                  rows={3}
                />
              </div>

              <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
                {submitting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="mr-2 h-4 w-4" />
                )}
                Analyze Plastic
              </Button>
            </form>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="lg:col-span-2"
      >
        <Card className="h-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ImagePlus className="h-5 w-5 text-emerald-600" />
              Plastic Image
            </CardTitle>
            <CardDescription>Drag & drop or click to upload a photo</CardDescription>
          </CardHeader>
          <CardContent>
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
            />
            <AnimatePresence mode="wait">
              {image ? (
                <motion.div
                  key="preview"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  className="group relative overflow-hidden rounded-xl border border-border"
                >
                  <img src={image} alt="Plastic preview" className="h-64 w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                    <span className="truncate rounded-md bg-black/50 px-2 py-1 text-xs text-white backdrop-blur">
                      {imageName}
                    </span>
                    <Button
                      type="button" variant="secondary" size="icon"
                      className="h-8 w-8"
                      onClick={() => { setImage(null); setImageName(''); }}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-emerald-500 text-white shadow-lg">
                    <CheckCircle2 className="h-4 w-4" />
                  </div>
                </motion.div>
              ) : (
                <motion.button
                  key="drop"
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={onDrop}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className={cn(
                    'flex h-64 w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed transition-colors',
                    dragging
                      ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30'
                      : 'border-border hover:border-emerald-400 hover:bg-accent/50',
                  )}
                >
                  <div className="grid h-14 w-14 place-items-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40">
                    <Upload className="h-6 w-6" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-semibold">Drop image here</p>
                    <p className="text-xs text-muted-foreground">or click to browse</p>
                  </div>
                </motion.button>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
