import { supabase } from '@/lib/supabase';
import type {
  AiPrediction,
  AiResult,
  AnalyticsData,
  Batch,
  Collection,
  DashboardStats,
  Decision,
  DecisionAction,
} from '@/types';
import { CO2_PER_KG, PAVERS_PER_KG, analyzePlastic, runDecisionEngine } from './aiService';
import { generateBatchCode, generateQrDataUrl, buildBatchUrl } from './qrService';

// ---------- Collections ----------

export async function createCollection(input: {
  collector_name: string;
  location: string;
  weight_kg: number;
  collected_at: string;
  image_path: string | null;
  notes?: string;
}): Promise<Collection> {
  const { data, error } = await supabase
    .from('collections')
    .insert({
      collector_name: input.collector_name,
      location: input.location,
      weight_kg: input.weight_kg,
      collected_at: input.collected_at,
      image_path: input.image_path,
      notes: input.notes ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return data as Collection;
}

export async function listCollections(limit = 100): Promise<Collection[]> {
  const { data, error } = await supabase
    .from('collections')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as Collection[];
}

// ---------- Batches ----------

export async function createBatch(collectionId: string): Promise<{
  batch: Batch;
  qrDataUrl: string;
}> {
  const batchCode = generateBatchCode();
  const traceUrl = buildBatchUrl(batchCode);
  const qrDataUrl = await generateQrDataUrl(traceUrl);

  const { data, error } = await supabase
    .from('batches')
    .insert({
      batch_code: batchCode,
      collection_id: collectionId,
      qr_path: qrDataUrl,
      status: 'collected',
    })
    .select()
    .single();
  if (error) throw error;
  return { batch: data as Batch, qrDataUrl };
}

export async function getBatchByCode(code: string): Promise<Batch | null> {
  const { data, error } = await supabase
    .from('batches')
    .select(
      `
      *,
      collection:collections(*),
      ai_result:ai_results(*),
      decision:decisions(*)
    `,
    )
    .eq('batch_code', code)
    .maybeSingle();
  if (error) throw error;
  return (data as Batch) ?? null;
}

export async function getBatchById(id: string): Promise<Batch | null> {
  const { data, error } = await supabase
    .from('batches')
    .select(
      `
      *,
      collection:collections(*),
      ai_result:ai_results(*),
      decision:decisions(*)
    `,
    )
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return (data as Batch) ?? null;
}

export async function listBatches(limit = 100): Promise<Batch[]> {
  const { data, error } = await supabase
    .from('batches')
    .select(
      `
      *,
      collection:collections(*),
      ai_result:ai_results(*),
      decision:decisions(*)
    `,
    )
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as Batch[];
}

export async function updateBatchStatus(
  batchId: string,
  status: Batch['status'],
): Promise<void> {
  const { error } = await supabase
    .from('batches')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', batchId);
  if (error) throw error;
}

// ---------- AI + Decision (analyze flow) ----------

/**
 * Run the AI service, persist the AI result, run the decision engine,
 * persist the decision, and advance the batch status. Returns the full
 * enriched batch.
 */
export async function analyzeBatch(
  batchId: string,
  imageDataUrl: string | null,
): Promise<{ batch: Batch; prediction: AiPrediction }> {
  const prediction = analyzePlastic(imageDataUrl);
  const outcome = runDecisionEngine(prediction);

  // Persist AI result
  const { error: aiErr } = await supabase.from('ai_results').insert({
    batch_id: batchId,
    plastic_type: prediction.plastic_type,
    confidence: prediction.confidence,
    contamination_pct: prediction.contamination_pct,
    moisture_pct: prediction.moisture_pct,
    quality_score: prediction.quality_score,
    status: prediction.status,
    recommendation: prediction.recommendation,
    raw: prediction.raw,
  });
  if (aiErr) throw aiErr;

  // Persist decision
  const { error: decErr } = await supabase.from('decisions').insert({
    batch_id: batchId,
    decision: outcome.decision,
    action: outcome.action,
    reason: outcome.reason,
  });
  if (decErr) throw decErr;

  // Advance batch status
  const nextStatus =
    outcome.decision === 'accepted' ? 'approved' : 'rejected';
  await updateBatchStatus(batchId, nextStatus);

  const batch = await getBatchById(batchId);
  return { batch: batch!, prediction };
}

// ---------- Dashboard / Analytics ----------

export async function getDashboardStats(): Promise<DashboardStats> {
  const [collections, batches, aiResults, decisions] = await Promise.all([
    supabase.from('collections').select('weight_kg'),
    supabase.from('batches').select('id, status'),
    supabase.from('ai_results').select('status, confidence, quality_score'),
    supabase.from('decisions').select('action'),
  ]);

  if (collections.error) throw collections.error;
  if (batches.error) throw batches.error;
  if (aiResults.error) throw aiResults.error;
  if (decisions.error) throw decisions.error;

  const totalCollectedKg = (collections.data ?? []).reduce(
    (s, c) => s + Number(c.weight_kg),
    0,
  );

  const accepted = (aiResults.data ?? []).filter((r) => r.status === 'accepted');
  const rejected = (aiResults.data ?? []).filter((r) => r.status === 'rejected');

  const paversProduced = (decisions.data ?? []).filter(
    (d) => d.action === 'paver',
  ).length;

  // CO₂ saved: accepted weight * factor. Approximate accepted weight by
  // proportion of accepted results applied to total collected.
  const acceptedRatio =
    (aiResults.data ?? []).length > 0
      ? accepted.length / (aiResults.data ?? []).length
      : 0;
  const acceptedWeightKg = totalCollectedKg * acceptedRatio;
  const co2SavedKg = Math.round(acceptedWeightKg * CO2_PER_KG);

  // AI accuracy: simulated as average confidence of accepted results.
  const aiAccuracy =
    accepted.length > 0
      ? Math.round(
          accepted.reduce((s, r) => s + Number(r.confidence), 0) /
            accepted.length,
        )
      : 0;

  return {
    totalCollectedKg: Math.round(totalCollectedKg * 100) / 100,
    acceptedCount: accepted.length,
    rejectedCount: rejected.length,
    paversProduced,
    co2SavedKg,
    aiAccuracy,
    totalBatches: (batches.data ?? []).length,
  };
}

function monthKey(d: string | Date): string {
  const date = typeof d === 'string' ? new Date(d) : d;
  return date.toLocaleString('en-US', { month: 'short' });
}

export async function getAnalytics(): Promise<AnalyticsData> {
  const [collections, aiResults, decisions] = await Promise.all([
    supabase
      .from('collections')
      .select('weight_kg, collected_at')
      .order('collected_at', { ascending: true }),
    supabase.from('ai_results').select('plastic_type, quality_score, status'),
    supabase.from('decisions').select('action'),
  ]);

  if (collections.error) throw collections.error;
  if (aiResults.error) throw aiResults.error;
  if (decisions.error) throw decisions.error;

  // Monthly collection trend
  const monthlyMap = new Map<
    string,
    { collected: number; accepted: number; rejected: number }
  >();
  for (const c of collections.data ?? []) {
    const k = monthKey(c.collected_at);
    const cur = monthlyMap.get(k) ?? { collected: 0, accepted: 0, rejected: 0 };
    cur.collected += Number(c.weight_kg);
    monthlyMap.set(k, cur);
  }
  // Approximate accepted/rejected per month by overall ratio
  const aiData = aiResults.data ?? [];
  const accRatio =
    aiData.length > 0
      ? aiData.filter((a) => a.status === 'accepted').length / aiData.length
      : 0;
  const monthly = Array.from(monthlyMap.entries()).map(([month, v]) => ({
    month,
    collected: Math.round(v.collected * 100) / 100,
    accepted: Math.round(v.collected * accRatio * 100) / 100,
    rejected: Math.round(v.collected * (1 - accRatio) * 100) / 100,
  }));

  // Plastic type distribution
  const typeMap = new Map<string, { count: number; weight: number }>();
  for (const a of aiData) {
    const cur = typeMap.get(a.plastic_type) ?? { count: 0, weight: 0 };
    cur.count += 1;
    typeMap.set(a.plastic_type, cur);
  }
  const totalWeight = (collections.data ?? []).reduce(
    (s, c) => s + Number(c.weight_kg),
    0,
  );
  const plasticTypes = Array.from(typeMap.entries()).map(([type, v]) => ({
    type,
    count: v.count,
    weight:
      aiData.length > 0
        ? Math.round((v.count / aiData.length) * totalWeight * 100) / 100
        : 0,
  }));

  // Quality buckets
  const buckets = [
    { bucket: '0-40', min: 0, max: 40, count: 0 },
    { bucket: '41-60', min: 41, max: 60, count: 0 },
    { bucket: '61-80', min: 61, max: 80, count: 0 },
    { bucket: '81-100', min: 81, max: 100, count: 0 },
  ];
  for (const a of aiData) {
    const b = buckets.find(
      (x) => a.quality_score >= x.min && a.quality_score <= x.max,
    );
    if (b) b.count += 1;
  }
  const qualityBuckets = buckets.map(({ bucket, count }) => ({ bucket, count }));

  // Decision distribution
  const actionLabels: Record<DecisionAction, string> = {
    paver: 'Paver',
    recycling: 'Recycling',
    road_mix: 'Road Mix',
    none: 'Rejected',
  };
  const decMap = new Map<string, number>();
  for (const d of decisions.data ?? []) {
    const label = actionLabels[d.action as DecisionAction] ?? d.action;
    decMap.set(label, (decMap.get(label) ?? 0) + 1);
  }
  const decArr = Array.from(decMap.entries()).map(([action, count]) => ({
    action,
    count,
  }));

  // CO2 trend (reuse monthly collected * factor * accRatio)
  const co2Trend = monthly.map((m) => ({
    month: m.month,
    collected: Math.round(m.accepted * CO2_PER_KG),
    accepted: 0,
    rejected: 0,
  }));

  const totals = await getDashboardStats();

  return {
    monthly,
    plasticTypes,
    qualityBuckets,
    decisions: decArr,
    co2Trend,
    totals,
  };
}

// ---------- Reports audit ----------

export async function logReport(
  kind: 'pdf' | 'excel',
  filters: Record<string, unknown>,
): Promise<void> {
  const { error } = await supabase.from('reports').insert({ kind, filters });
  if (error) throw error;
}
