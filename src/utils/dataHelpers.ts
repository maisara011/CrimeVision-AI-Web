import type { GenericRow, NationalCrimeRecord, StateCrimeRow } from '../types/crime';

/** Maps NCRB Excel State/UT names to official TopoJSON `st_nm` property names. */
export const STATE_TO_GEO_NAME: Record<string, string> = {
  'A&N Islands': 'Andaman and Nicobar Islands',
  'D&N Haveli Daman & Diu': 'Dadra and Nagar Haveli and Daman and Diu',
  'Jammu & Kashmir': 'Jammu and Kashmir',
};

/** Reverse mapping so GeoJSON tooltips can display original dataset info. */
export const GEO_TO_STATE_NAME: Record<string, string> = Object.entries(
  STATE_TO_GEO_NAME
).reduce<Record<string, string>>((acc, [excelName, geoName]) => {
  acc[geoName] = excelName;
  return acc;
}, {});

/** Exact choropleth color stops from the original Streamlit app */
export const CHOROPLETH_SCALE = ['#fff5f0', '#fcbba1', '#fb6a4a', '#cb181d', '#67000d'];

export function interpolateHexColor(colorA: string, colorB: string, t: number): string {
  const clampT = Math.max(0, Math.min(1, t));
  const a = parseInt(colorA.slice(1), 16);
  const b = parseInt(colorB.slice(1), 16);
  const ar = (a >> 16) & 255;
  const ag = (a >> 8) & 255;
  const ab = a & 255;
  const br = (b >> 16) & 255;
  const bg = (b >> 8) & 255;
  const bb = b & 255;
  const r = Math.round(ar + (br - ar) * clampT);
  const g = Math.round(ag + (bg - ag) * clampT);
  const bl = Math.round(ab + (bb - ab) * clampT);
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
}

export function getChoroplethColor(value: number | null, minVal: number, maxVal: number): string {
  if (value === null || Number.isNaN(value)) {
    return '#1e293b';
  }
  if (maxVal <= minVal) {
    return CHOROPLETH_SCALE[2];
  }
  const ratio = Math.max(0, Math.min(1, (value - minVal) / (maxVal - minVal)));
  const scaled = ratio * (CHOROPLETH_SCALE.length - 1);
  const lowIdx = Math.floor(scaled);
  const highIdx = Math.min(CHOROPLETH_SCALE.length - 1, lowIdx + 1);
  const localT = scaled - lowIdx;
  return interpolateHexColor(CHOROPLETH_SCALE[lowIdx], CHOROPLETH_SCALE[highIdx], localT);
}

export function formatNumber(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

export function formatTitleCase(col: string): string {
  return col
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function normalizeColumnName(name: string): string {
  return String(name).trim().toLowerCase().replace(/\s+/g, '_');
}

export function downloadCsv(rows: GenericRow[], filename: string): void {
  if (!rows.length) return;
  const headers = Array.from(
    rows.reduce((set, row) => {
      Object.keys(row).forEach((k) => set.add(k));
      return set;
    }, new Set<string>())
  );

  const escapeCell = (val: unknown): string => {
    const str = val === null || val === undefined ? '' : String(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => headers.map((h) => escapeCell(row[h])).join(',')),
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function getStateCrimeMapForYear(
  rows: StateCrimeRow[],
  year: string
): Record<string, { displayName: string; originalName: string; value: number | null }> {
  const result: Record<string, { displayName: string; originalName: string; value: number | null }> = {};
  for (const row of rows) {
    const geoName = STATE_TO_GEO_NAME[row.States_UT] ?? row.States_UT;
    result[geoName] = {
      displayName: geoName,
      originalName: row.States_UT,
      value: row.values[year] ?? null,
    };
  }
  return result;
}

export function deduplicateRows<T extends GenericRow>(rows: T[]): { unique: T[]; removed: number } {
  const seen = new Set<string>();
  const unique: T[] = [];
  let removed = 0;
  for (const row of rows) {
    const key = JSON.stringify(row);
    if (seen.has(key)) {
      removed += 1;
    } else {
      seen.add(key);
      unique.push(row);
    }
  }
  return { unique, removed };
}

export interface ColumnSummary {
  column: string;
  count: number;
  mean: number;
  std: number;
  min: number;
  q25: number;
  q50: number;
  q75: number;
  max: number;
}

function quantile(sorted: number[], q: number): number {
  if (!sorted.length) return 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

export function computeNumericSummaries(rows: GenericRow[], columns: string[]): ColumnSummary[] {
  const summaries: ColumnSummary[] = [];
  for (const col of columns) {
    const nums = rows
      .map((r) => {
        const v = r[col];
        if (v === null || v === undefined || v === '') return NaN;
        return typeof v === 'number' ? v : Number(String(v).replace(/,/g, ''));
      })
      .filter((n) => Number.isFinite(n))
      .sort((a, b) => a - b);

    if (nums.length === 0) continue;
    const count = nums.length;
    const mean = nums.reduce((a, b) => a + b, 0) / count;
    const variance =
      count > 1 ? nums.reduce((acc, v) => acc + (v - mean) ** 2, 0) / (count - 1) : 0;
    const std = Math.sqrt(variance);

    summaries.push({
      column: col,
      count,
      mean,
      std,
      min: nums[0],
      q25: quantile(nums, 0.25),
      q50: quantile(nums, 0.5),
      q75: quantile(nums, 0.75),
      max: nums[count - 1],
    });
  }
  return summaries;
}

export function getNationalNumericValue(row: NationalCrimeRecord, key: string): number {
  const val = row[key];
  return typeof val === 'number' && Number.isFinite(val) ? val : Number(val) || 0;
}
