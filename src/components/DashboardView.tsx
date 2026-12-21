import React, { useMemo } from 'react';
import {
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { NationalCrimeRecord } from '../types/crime';
import { formatNumber, getNationalNumericValue } from '../utils/dataHelpers';

interface DashboardViewProps {
  nationalData: NationalCrimeRecord[];
}

const PIE_COLORS = ['#636EFA', '#EF553B', '#00CC96', '#AB63FA', '#FFA15A'];

export const DashboardView: React.FC<DashboardViewProps> = ({ nationalData }) => {
  const { latestYear, totalCrimes, population, crimeRate, trendData, pieData } = useMemo(() => {
    const sorted = [...nationalData].sort((a, b) => Number(a.year) - Number(b.year));
    const latest = sorted[sorted.length - 1];

    const crimesSum = {
      Murder: sorted.reduce((s, r) => s + getNationalNumericValue(r, 'murder'), 0),
      Rape: sorted.reduce((s, r) => s + getNationalNumericValue(r, 'rape'), 0),
      Robbery: sorted.reduce((s, r) => s + getNationalNumericValue(r, 'robbery'), 0),
      Theft: sorted.reduce((s, r) => s + getNationalNumericValue(r, 'theft'), 0),
      Riots: sorted.reduce((s, r) => s + getNationalNumericValue(r, 'riots'), 0),
    };

    return {
      latestYear: latest ? Number(latest.year) : 2022,
      totalCrimes: latest ? getNationalNumericValue(latest, 'total_cognizable_crimes_under_ipc') : 0,
      population: latest ? getNationalNumericValue(latest, 'population') : 0,
      crimeRate: latest ? getNationalNumericValue(latest, 'total_crimes_per_million') : 0,
      trendData: sorted.map((r) => ({
        year: Number(r.year),
        total: getNationalNumericValue(r, 'total_cognizable_crimes_under_ipc'),
      })),
      pieData: Object.entries(crimesSum).map(([name, value]) => ({ name, value })),
    };
  }, [nationalData]);

  return (
    <div className="space-y-8">
      {/* 3 KPI Cards matching original layout */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-2xl bg-gradient-to-br from-[#1E293B] to-[#111827] border border-slate-700/60 hover:border-violet-500/60 px-6 py-7 text-center transition-all duration-200 hover:-translate-y-0.5 shadow-lg shadow-black/25">
          <p className="text-[15px] font-medium text-[#D8B4FE] mb-2">
            Total Crimes ({latestYear})
          </p>
          <p className="text-3xl xl:text-4xl font-extrabold text-white font-mono tabular-nums tracking-tight">
            {formatNumber(totalCrimes)}
          </p>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-[#1E293B] to-[#111827] border border-slate-700/60 hover:border-violet-500/60 px-6 py-7 text-center transition-all duration-200 hover:-translate-y-0.5 shadow-lg shadow-black/25">
          <p className="text-[15px] font-medium text-[#D8B4FE] mb-2">
            Population ({latestYear})
          </p>
          <p className="text-3xl xl:text-4xl font-extrabold text-white font-mono tabular-nums tracking-tight">
            {formatNumber(population)}
          </p>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-[#1E293B] to-[#111827] border border-slate-700/60 hover:border-violet-500/60 px-6 py-7 text-center transition-all duration-200 hover:-translate-y-0.5 shadow-lg shadow-black/25">
          <p className="text-[15px] font-medium text-[#D8B4FE] mb-2">
            Crime Rate (per Million)
          </p>
          <p className="text-3xl xl:text-4xl font-extrabold text-white font-mono tabular-nums tracking-tight">
            {crimeRate.toFixed(2)}
          </p>
        </div>
      </div>

      <div className="h-px bg-slate-800" />

      {/* National Crime Trend Line Chart */}
      <section className="rounded-2xl bg-[#0F172A]/70 border border-slate-800 p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
          <h3 className="text-xl font-bold text-white">National Crime Trend</h3>
          <span className="text-xs text-slate-400 font-mono tabular-nums">
            {trendData[0]?.year ?? 2000} – {latestYear} · Total Cognizable IPC Crimes
          </span>
        </div>
        <div className="h-[420px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trendData} margin={{ top: 12, right: 24, left: 16, bottom: 16 }}>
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
                tickFormatter={(v: number) => `${(v / 1_000_000).toFixed(1)}M`}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0F172A',
                  border: '1px solid rgba(139, 92, 246, 0.45)',
                  borderRadius: '10px',
                  color: '#F8FAFC',
                }}
                labelFormatter={(label) => `Year: ${label}`}
                formatter={(value) => [formatNumber(Number(value ?? 0)), 'Total IPC Crimes']}
              />
              <Line
                type="monotone"
                dataKey="total"
                name="Total IPC Crimes"
                stroke="#636EFA"
                strokeWidth={2.5}
                dot={{ r: 4, fill: '#636EFA', stroke: '#0B1120', strokeWidth: 1.5 }}
                activeDot={{ r: 6, fill: '#C084FC', stroke: '#FFFFFF', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="h-px bg-slate-800" />

      {/* Crime Distribution Pie Chart */}
      <section className="rounded-2xl bg-[#0F172A]/70 border border-slate-800 p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
          <h3 className="text-xl font-bold text-white">Crime Distribution</h3>
          <span className="text-xs text-slate-400">
            Cumulative share · Murder, Rape, Robbery, Theft, Riots
          </span>
        </div>
        <div className="h-[440px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="48%"
                outerRadius="72%"
                stroke="#0B1120"
                strokeWidth={2}
                label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(1)}%`}
                labelLine={{ stroke: '#64748B' }}
              >
                {pieData.map((entry, idx) => (
                  <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0F172A',
                  border: '1px solid rgba(139, 92, 246, 0.45)',
                  borderRadius: '10px',
                  color: '#F8FAFC',
                }}
                formatter={(value) => [formatNumber(Number(value ?? 0)), 'Total Cases']}
              />
              <Legend
                verticalAlign="bottom"
                wrapperStyle={{ color: '#E2E8F0', fontSize: '13px', paddingTop: '12px' }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
};
