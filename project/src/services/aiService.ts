import type {
  AiPrediction,
  PlasticType,
} from '@/types';
import { PLASTIC_TYPES } from '@/types';

/**
 * AI Service Layer
 * ----------------
 * Simulates plastic classification. The public API (`analyzePlastic`) is
 * intentionally identical to what a real model wrapper would expose, so this
 * file can later be swapped for a YOLOv8 / TensorFlow / OpenCV implementation
 * without touching the rest of the app.
 *
 * A real implementation would:
 *   1. Preprocess the uploaded image (resize / normalize).
 *   2. Run inference against a trained model.
 *   3. Post-process logits into a plastic-type distribution.
 *   4. Derive contamination / moisture / quality from auxiliary heads or
 *      heuristic post-processing.
 *
 * For now we generate realistic, reproducible-ish values.
 */

const RECOMMENDATIONS: Record<PlasticType, string> = {
  PET: 'Send to recycling stream for bottle-grade pellet regeneration.',
  HDPE: 'High-grade input — route to paver manufacturing line.',
  LDPE: 'Suitable for road-mix asphalt binder additive.',
  PP: 'Process through polypropylene recycling line.',
  PVC: 'Quarantine — chlorine content makes recycling hazardous.',
  'Mixed Plastic': 'Reject — unsortable stream, send to landfill diversion.',
};

function rand(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Simulate an AI classification pass on an uploaded plastic image.
 * Returns a prediction that mirrors what a real model would return.
 */
export function analyzePlastic(_imageDataUrl: string | null): AiPrediction {
  // Weighted plastic-type prior — PET and HDPE dominate real waste streams.
  const plasticType = pick<PlasticType>(
    (() => {
      const r = Math.random();
      if (r < 0.3) return ['PET'] as PlasticType[];
      if (r < 0.55) return ['HDPE'] as PlasticType[];
      if (r < 0.7) return ['LDPE'] as PlasticType[];
      if (r < 0.82) return ['PP'] as PlasticType[];
      if (r < 0.9) return ['PVC'] as PlasticType[];
      return ['Mixed Plastic'] as PlasticType[];
    })(),
  );

  const confidence = Number(rand(72, 99).toFixed(2));
  const contamination_pct = Number(rand(0, 25).toFixed(2));
  const moisture_pct = Number(rand(0, 30).toFixed(2));

  // Quality score blends confidence, contamination, moisture.
  const quality_score = Math.round(
    Math.max(
      0,
      Math.min(
        100,
        confidence * 0.5 +
          (100 - contamination_pct) * 0.3 +
          (100 - moisture_pct) * 0.2,
      ),
    ),
  );

  const status =
    plasticType === 'Mixed Plastic' || quality_score < 60
      ? 'rejected'
      : 'accepted';

  return {
    plastic_type: plasticType,
    confidence,
    contamination_pct,
    moisture_pct,
    quality_score,
    status,
    recommendation: RECOMMENDATIONS[plasticType],
    raw: {
      model: 'plastictrace-sim-v1',
      type_distribution: PLASTIC_TYPES.map((t) => ({
        type: t,
        score: Number(rand(0.01, t === plasticType ? 0.9 : 0.2).toFixed(3)),
      })),
      inference_ms: Math.round(rand(40, 220)),
      image_size: 'simulated',
    },
  };
}

/**
 * Decision Engine
 * ---------------
 * Rules-based routing derived from an AI prediction. Kept here (next to the
 * AI layer) so the model + rules evolve together.
 *
 * Rules:
 *   HDPE  + contamination < 5% + quality > 80  -> Paver
 *   PET                                          -> Recycling
 *   Mixed Plastic                                -> Reject
 *   quality < 60                                 -> Reject
 *   LDPE                                         -> Road Mix
 */
export interface DecisionOutcome {
  decision: 'accepted' | 'rejected';
  action: 'paver' | 'recycling' | 'road_mix' | 'none';
  reason: string;
}

export function runDecisionEngine(p: AiPrediction): DecisionOutcome {
  if (p.plastic_type === 'Mixed Plastic') {
    return {
      decision: 'rejected',
      action: 'none',
      reason: 'Mixed plastic stream cannot be sorted — reject batch.',
    };
  }
  if (p.quality_score < 60) {
    return {
      decision: 'rejected',
      action: 'none',
      reason: `Quality score ${p.quality_score} below 60 threshold — reject batch.`,
    };
  }
  if (p.plastic_type === 'HDPE' && p.contamination_pct < 5 && p.quality_score > 80) {
    return {
      decision: 'accepted',
      action: 'paver',
      reason: 'HDPE with low contamination and high quality — route to paver manufacturing.',
    };
  }
  if (p.plastic_type === 'PET') {
    return {
      decision: 'accepted',
      action: 'recycling',
      reason: 'PET detected — route to recycling stream.',
    };
  }
  if (p.plastic_type === 'LDPE') {
    return {
      decision: 'accepted',
      action: 'road_mix',
      reason: 'LDPE detected — route to road-mix asphalt additive line.',
    };
  }
  if (p.plastic_type === 'PP') {
    return {
      decision: 'accepted',
      action: 'recycling',
      reason: 'PP detected — route to polypropylene recycling line.',
    };
  }
  if (p.plastic_type === 'PVC') {
    return {
      decision: 'rejected',
      action: 'none',
      reason: 'PVC contains chlorine — hazardous to recycle, reject batch.',
    };
  }
  return {
    decision: 'rejected',
    action: 'none',
    reason: 'No matching rule — reject by default.',
  };
}

// CO₂ saved per kg of plastic recycled (kg CO₂ equivalent). Industry estimate.
export const CO2_PER_KG = 1.5;
// Average pavers produced per kg of accepted HDPE-grade plastic.
export const PAVERS_PER_KG = 2;
