import QRCode from 'qrcode';

/**
 * Generate a QR code as a data URL encoding the given payload (here, a
 * traceability URL pointing at the batch detail route).
 */
export async function generateQrDataUrl(payload: string): Promise<string> {
  return QRCode.toDataURL(payload, {
    width: 320,
    margin: 1,
    color: { dark: '#064e3b', light: '#ffffff' },
    errorCorrectionLevel: 'M',
  });
}

/** Build the public traceability URL for a batch code. */
export function buildBatchUrl(batchCode: string): string {
  const base = window.location.origin + window.location.pathname;
  return `${base}#/batch/${batchCode}`;
}

/** Generate a human-readable batch code, e.g. PT-2026-07-A8F3. */
export function generateBatchCode(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `PT-${yyyy}-${mm}-${rand}`;
}
