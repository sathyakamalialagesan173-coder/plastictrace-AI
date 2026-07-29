import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import type { AnalyticsData, Batch, Collection } from '@/types';
import { logReport } from './dataService';

const BRAND = 'PlasticTrace AI';

function header(doc: jsPDF, title: string) {
  doc.setFillColor(6, 78, 59); // emerald-900
  doc.rect(0, 0, 210, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(BRAND, 14, 16);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text(title, 14, 22);
  doc.setTextColor(20, 20, 20);
  doc.text(
    `Generated ${new Date().toLocaleString()}`,
    14,
    34,
  );
}

export async function generatePdfReport(
  collections: Collection[],
  batches: Batch[],
  analytics: AnalyticsData,
): Promise<void> {
  const doc = new jsPDF();
  header(doc, 'Collection Summary Report');

  let y = 44;
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Overview', 14, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const t = analytics.totals;
  doc.text(`Total Plastic Collected: ${t.totalCollectedKg} kg`, 14, y); y += 5;
  doc.text(`Accepted Batches: ${t.acceptedCount}`, 14, y); y += 5;
  doc.text(`Rejected Batches: ${t.rejectedCount}`, 14, y); y += 5;
  doc.text(`Pavers Produced: ${t.paversProduced}`, 14, y); y += 5;
  doc.text(`Estimated CO2 Saved: ${t.co2SavedKg} kg`, 14, y); y += 5;
  doc.text(`AI Prediction Accuracy: ${t.aiAccuracy}%`, 14, y); y += 8;

  // Plastic types table
  autoTable(doc, {
    startY: y,
    head: [['Plastic Type', 'Count', 'Weight (kg)']],
    body: analytics.plasticTypes.map((p) => [p.type, p.count, p.weight]),
    theme: 'striped',
    headStyles: { fillColor: [16, 122, 87] },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;

  // Quality stats
  autoTable(doc, {
    startY: y,
    head: [['Quality Bucket', 'Count']],
    body: analytics.qualityBuckets.map((q) => [q.bucket, q.count]),
    theme: 'striped',
    headStyles: { fillColor: [16, 122, 87] },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;

  // Recent collections
  autoTable(doc, {
    startY: y,
    head: [['Collector', 'Location', 'Weight (kg)', 'Date']],
    body: collections.slice(0, 25).map((c) => [
      c.collector_name,
      c.location,
      c.weight_kg,
      new Date(c.collected_at).toLocaleDateString(),
    ]),
    theme: 'striped',
    headStyles: { fillColor: [16, 122, 87] },
  });

  doc.save(`plastictrace-report-${Date.now()}.pdf`);
  await logReport('pdf', { collections: collections.length });
}

export async function generateExcelReport(
  collections: Collection[],
  batches: Batch[],
  analytics: AnalyticsData,
): Promise<void> {
  const wb = XLSX.utils.book_new();

  const summary = [
    ['Metric', 'Value'],
    ['Total Plastic Collected (kg)', analytics.totals.totalCollectedKg],
    ['Accepted Batches', analytics.totals.acceptedCount],
    ['Rejected Batches', analytics.totals.rejectedCount],
    ['Pavers Produced', analytics.totals.paversProduced],
    ['Estimated CO2 Saved (kg)', analytics.totals.co2SavedKg],
    ['AI Prediction Accuracy (%)', analytics.totals.aiAccuracy],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summary), 'Summary');

  const typesData = [
    ['Plastic Type', 'Count', 'Weight (kg)'],
    ...analytics.plasticTypes.map((p) => [p.type, p.count, p.weight]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(typesData), 'Plastic Types');

  const qualityData = [
    ['Quality Bucket', 'Count'],
    ...analytics.qualityBuckets.map((q) => [q.bucket, q.count]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(qualityData), 'Quality Stats');

  const collData = [
    ['Collector', 'Location', 'Weight (kg)', 'Date', 'Notes'],
    ...collections.map((c) => [
      c.collector_name,
      c.location,
      c.weight_kg,
      new Date(c.collected_at).toLocaleString(),
      c.notes ?? '',
    ]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(collData), 'Collections');

  const batchData = [
    ['Batch Code', 'Status', 'Plastic Type', 'Quality', 'Decision'],
    ...batches.map((b) => [
      b.batch_code,
      b.status,
      b.ai_result?.plastic_type ?? '-',
      b.ai_result?.quality_score ?? '-',
      b.decision?.action ?? '-',
    ]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(batchData), 'Batches');

  XLSX.writeFile(wb, `plastictrace-report-${Date.now()}.xlsx`);
  await logReport('excel', { collections: collections.length });
}
