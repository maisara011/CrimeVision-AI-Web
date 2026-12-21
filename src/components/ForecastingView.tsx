import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { NationalCrimeRecord } from '../types/crime';
import { formatNumber, formatTitleCase, getNationalNumericValue } from '../utils/dataHelpers';

interface ForecastingViewProps {
  nationalData: NationalCrimeRecord[];
}

const FORECAST_CRIMES = ['murder', 'rape', 'robbery', 'theft'] as const;

export const ForecastingView: React.FC<ForecastingViewProps> = ({ nationalData }) => {
  const [selectedCrime, setSelectedCrime] = useState<string>(FORECAST_CRIMES[0]);
  const [yearsFuture, setYearsFuture] = useState<number>(5);

  const { chartData, lastYear, finalForecast } = useMemo(() => {
    const sorted = [...nationalData].sort((a, b) => Number(a.year) - Number(b.year));
    if (!sorted.length) {
      return { chartData: [], lastYear: 2022, finalForecast: 0 };
    }

    const growthRate = 0.03;
    const lastRow = sorted[sorted.length - 1];
    const maxYear = Number(lastRow.year);
    const lastValue = getNationalNumericValue(lastRow, selectedCrime);

    const points: {
      year: number;
      historical: number | null;
      forecast: number | null;
    }[] = sorted.map((r) => ({
      year: Number(r.year),
      historical: getNationalNumericValue(r, selectedCrime),
      forecast: Number(r.year) === maxYear ? lastValue : null,
    }));

    let latestProj = lastValue;
    for (let i = 1; i <= yearsFuture; i += 1) {
      latestProj = lastValue * Math.pow(1 + growthRate, i);
      points.push({
        year: maxYear + i,
        historical: null,
        forecast: Math.round(latestProj),
      });
    }

    return { chartData: points, lastYear: maxYear, finalForecast: Math.round(latestProj) };
  }, [nationalData, selectedCrime, yearsFuture]);

  const title = `${formatTitleCase(selectedCrime)} Forecast`;

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-white">Crime Forecasting</h2>

      <div className="rounded-2xl bg-[#0F172A]/70 border border-slate-800 p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label
            htmlFor="forecast-crime"
            className="block text-sm font-semibold text-slate-200 mb-2"
          >
            Select Crime Type
          </label>
          <select
            id="forecast-crime"
            value={selectedCrime}
            onChange={(e) => setSelectedCrime(e.target.value)}
            className="w-full bg-[#1F2937] border-2 border-[#8B5CF6] rounded-xl text-white px-4 py-3 text-base outline-none focus:ring-2 focus:ring-violet-500/40 cursor-pointer"
          >
            {FORECAST_CRIMES.map((crime) => (
              <option key={crime} value={crime} className="bg-[#111827] text-white">
                {crime}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="forecast-years" className="text-sm font-semibold text-slate-200">
              Forecast Years
            </label>
            <span className="font-mono tabular-nums text-base font-bold text-violet-300">
              {yearsFuture} {yearsFuture === 1 ? 'Year' : 'Years'}
            </span>
          </div>
          <div className="pt-2">
            <input
              id="forecast-years"
              type="range"
              min={1}
              max={10}
              step={1}
              value={yearsFuture}
              onChange={(e) => setYearsFuture(Number(e.target.value))}
              className="cv-slider w-full"
            />
            <div className="flex justify-between text-xs text-slate-400 font-mono tabular-nums mt-1.5">
              <span>1</span>
              <span>5</span>
              <span>10</span>
            </div>
          </div>
        </div>
      </div>

      <section className="rounded-2xl bg-[#0F172A]/70 border border-slate-800 p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
          <h3 className="text-xl font-bold text-white">{title}</h3>
          <span className="text-xs text-slate-400 font-mono tabular-nums">
            Projected {lastYear + yearsFuture}: {formatNumber(finalForecast)} · 3% annual growth
          </span>
        </div>

        <div className="h-[500px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 12, right: 24, left: 16, bottom: 16 }}>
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
                contentStyle={{
                  backgroundColor: '#0F172A',
                  border: '1px solid rgba(139, 92, 246, 0.45)',
                  borderRadius: '10px',
                  color: '#F8FAFC',
                }}
                labelFormatter={(label) => `Year: ${label}`}
                formatter={(value, name) =>
                  value === null || value === undefined
                    ? ['—', name]
                    : [formatNumber(Number(value)), name]
                }
              />
              <Legend
                verticalAlign="top"
                align="right"
                wrapperStyle={{ fontSize: '13px', paddingBottom: '12px' }}
              />
              <Line
                type="monotone"
                dataKey="historical"
                name="Historical"
                stroke="#636EFA"
                strokeWidth={2.5}
                connectNulls={false}
                dot={{ r: 3.5, fill: '#636EFA', stroke: '#0B1120', strokeWidth: 1.2 }}
                activeDot={{ r: 6, fill: '#93C5FD', stroke: '#FFFFFF', strokeWidth: 2 }}
              />
              <Line
                type="monotone"
                dataKey="forecast"
                name="Forecast"
                stroke="#EF553B"
                strokeWidth={2.5}
                strokeDasharray="6 4"
                connectNulls={false}
                dot={{ r: 4, fill: '#EF553B', stroke: '#0B1120', strokeWidth: 1.2 }}
                activeDot={{ r: 6, fill: '#FCA5A5', stroke: '#FFFFFF', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
};
