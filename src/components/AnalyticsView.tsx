import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { NationalCrimeRecord } from '../types/crime';
import { formatNumber, formatTitleCase, getNationalNumericValue, interpolateHexColor } from '../utils/dataHelpers';

interface AnalyticsViewProps {
  nationalData: NationalCrimeRecord[];
}

const CRIME_TYPES = ['murder', 'rape', 'robbery', 'theft', 'riots', 'hurt', 'cheating'] as const;

/** Matches Plotly's default Plasma continuous scale used in px.bar(color=selected) */
function getPlasmaColor(ratio: number): string {
  const stops = ['#0d0887', '#6a00a8', '#b12a90', '#e16462', '#fca636', '#f0f921'];
  const clamped = Math.max(0, Math.min(1, ratio));
  const scaled = clamped * (stops.length - 1);
  const lo = Math.floor(scaled);
  const hi = Math.min(stops.length - 1, lo + 1);
  return interpolateHexColor(stops[lo], stops[hi], scaled - lo);
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ nationalData }) => {
  const [selectedCrime, setSelectedCrime] = useState<string>(CRIME_TYPES[0]);

  const { chartData, minVal, maxVal } = useMemo(() => {
    const sorted = [...nationalData]
      .sort((a, b) => Number(a.year) - Number(b.year))
      .map((r) => ({
        year: Number(r.year),
        count: getNationalNumericValue(r, selectedCrime),
      }));
    const vals = sorted.map((d) => d.count);
    return {
      chartData: sorted,
      minVal: vals.length ? Math.min(...vals) : 0,
      maxVal: vals.length ? Math.max(...vals) : 1,
    };
  }, [nationalData, selectedCrime]);

  const title = `${formatTitleCase(selectedCrime)} Trend`;

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-white">Crime Analytics</h2>

      <div className="max-w-md">
        <label
          htmlFor="analytics-crime"
          className="block text-sm font-semibold text-slate-200 mb-2"
        >
          Select Crime Type
        </label>
        <select
          id="analytics-crime"
          value={selectedCrime}
          onChange={(e) => setSelectedCrime(e.target.value)}
          className="w-full bg-[#1F2937] border-2 border-[#8B5CF6] rounded-xl text-white px-4 py-3 text-base outline-none focus:ring-2 focus:ring-violet-500/40 cursor-pointer"
        >
          {CRIME_TYPES.map((crime) => (
            <option key={crime} value={crime} className="bg-[#111827] text-white">
              {crime}
            </option>
          ))}
        </select>
      </div>

      <section className="rounded-2xl bg-[#0F172A]/70 border border-slate-800 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <h3 className="text-xl font-bold text-white">{title}</h3>
          <div className="flex items-center gap-2 text-xs text-slate-400 font-mono tabular-nums">
            <span>{formatNumber(minVal)}</span>
            <div
              className="w-24 h-2.5 rounded-full"
              style={{
                background:
                  'linear-gradient(90deg, #0d0887 0%, #6a00a8 25%, #b12a90 50%, #e16462 75%, #fca636 90%, #f0f921 100%)',
              }}
            />
            <span>{formatNumber(maxVal)}</span>
          </div>
        </div>

        <div className="h-[500px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 12, right: 20, left: 16, bottom: 16 }}>
              <CartesianGrid stroke="#1E293B" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="year"
                stroke="#94A3B8"
                tick={{ fill: '#CBD5E1', fontSize: 12 }}
                tickLine={false}
              />
              <YAxis
                stroke="#94A3B8"
                tick={{ fill: '#CBD5E1', fontSize: 12 }}
                tickFormatter={(v: number) =>
                  v >= 1_000_000
                    ? `${(v / 1_000_000).toFixed(1)}M`
                    : v >= 1000
                    ? `${Math.round(v / 1000)}k`
                    : String(v)
                }
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                cursor={{ fill: 'rgba(139, 92, 246, 0.08)' }}
                contentStyle={{
                  backgroundColor: '#0F172A',
                  border: '1px solid rgba(139, 92, 246, 0.45)',
                  borderRadius: '10px',
                  color: '#F8FAFC',
                }}
                labelFormatter={(label) => `Year: ${label}`}
                formatter={(value) => [formatNumber(Number(value ?? 0)), formatTitleCase(selectedCrime)]}
              />
              <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={44}>
                {chartData.map((entry) => {
                  const ratio = maxVal > minVal ? (entry.count - minVal) / (maxVal - minVal) : 0.5;
                  return <Cell key={entry.year} fill={getPlasmaColor(ratio)} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
};
