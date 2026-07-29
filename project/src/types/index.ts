// Core domain types for PlasticTrace AI

export type PlasticType =
  | 'PET'
  | 'HDPE'
  | 'LDPE'
  | 'PP'
  | 'PVC'
  | 'Mixed Plastic';

export const PLASTIC_TYPES: PlasticType[] = [
  'PET',
  'HDPE',
  'LDPE',
  'PP',
  'PVC',
  'Mixed Plastic',
];

export type BatchStatus =
  | 'collected'
  | 'ai_analyzed'
  | 'approved'
  | 'manufacturing'
  | 'completed'
  | 'rejected';

export const BATCH_STATUSES: BatchStatus[] = [
  'collected',
  'ai_analyzed',
  'approved',
  'manufacturing',
  'completed',
  'rejected',
];

export type AiStatus = 'accepted' | 'rejected';

export type DecisionAction = 'paver' | 'recycling' | 'road_mix' | 'none';

export interface Collector {
  id: string;
  name: string;
  location: string;
  phone: string | null;
  created_at: string;
}

export interface Collection {
  id: string;
  collector_id: string | null;
  collector_name: string;
  location: string;
  weight_kg: number;
  collected_at: string;
  image_path: string | null;
  notes: string | null;
  created_at: string;
}

export interface Batch {
  id: string;
  batch_code: string;
  collection_id: string;
  qr_path: string | null;
  status: BatchStatus;
  created_at: string;
  updated_at: string;
  // joined fields (optional, populated by queries)
  collection?: Collection;
  ai_result?: AiResult;
  decision?: Decision;
}

export interface AiResult {
  id: string;
  batch_id: string;
  plastic_type: PlasticType;
  confidence: number;
  contamination_pct: number;
  moisture_pct: number;
  quality_score: number;
  status: AiStatus;
  recommendation: string;
  raw: Record<string, unknown> | null;
  created_at: string;
}

export interface Decision {
  id: string;
  batch_id: string;
  decision: 'accepted' | 'rejected';
  action: DecisionAction;
  reason: string;
  created_at: string;
}

export interface ReportRecord {
  id: string;
  kind: 'pdf' | 'excel';
  filters: Record<string, unknown> | null;
  generated_by: string;
  created_at: string;
}

// Shape returned by the AI service layer (before persistence)
export interface AiPrediction {
  plastic_type: PlasticType;
  confidence: number;
  contamination_pct: number;
  moisture_pct: number;
  quality_score: number;
  status: AiStatus;
  recommendation: string;
  raw: Record<string, unknown>;
}

export interface DashboardStats {
  totalCollectedKg: number;
  acceptedCount: number;
  rejectedCount: number;
  paversProduced: number;
  co2SavedKg: number;
  aiAccuracy: number;
  totalBatches: number;
}

export interface MonthlyPoint {
  month: string;
  collected: number;
  accepted: number;
  rejected: number;
}

export interface PlasticTypePoint {
  type: string;
  count: number;
  weight: number;
}

export interface QualityBucket {
  bucket: string;
  count: number;
}

export interface DecisionPoint {
  action: string;
  count: number;
}

export interface AnalyticsData {
  monthly: MonthlyPoint[];
  plasticTypes: PlasticTypePoint[];
  qualityBuckets: QualityBucket[];
  decisions: DecisionPoint[];
  co2Trend: MonthlyPoint[];
  totals: DashboardStats;
}
