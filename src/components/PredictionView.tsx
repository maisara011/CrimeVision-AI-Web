import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Sparkles } from 'lucide-react';
import type { StateCrimeDataset } from '../types/crime';
import { formatNumber } from '../utils/dataHelpers';

interface PredictionViewProps {
  stateData: StateCrimeDataset;
}

interface PredictionResult {
  state: string;
  year: number;
  baseCrime: number;
  baseYear: string;
  predicted: number;
  risk: 'Low' | 'Medium' | 'High';
  colorHex: string;
  textClass: string;
  badgeBgClass: string;
}

function CrimeGaugeChart({
  state,
  value,
  maxValue,
  colorHex,
}: {
  state: string;
  value: number;
  maxValue: number;
  colorHex: string;
}) {
  const safeMax = Math.max(maxValue, 1);
  const ratio = Math.max(0, Math.min(1, value / safeMax));
  const cx = 250;
  const cy = 220;
  const radius = 155;
  const strokeWidth = 34;

  const startAngle = Math.PI;
  const endAngle = 0;
  const valueAngle = Math.PI - ratio * Math.PI;

  const polar = (angle: number) => ({
    x: cx + radius * Math.cos(angle),
    y: cy - radius * Math.sin(angle),
  });

  const bgStart = polar(startAngle);
  const bgEnd = polar(endAngle);
  const valEnd = polar(valueAngle);

  const bgPath = `M ${bgStart.x} ${bgStart.y} A ${radius} ${radius} 0 0 1 ${bgEnd.x} ${bgEnd.y}`;
  const valPath = `M ${bgStart.x} ${bgStart.y} A ${radius} ${radius} 0 0 1 ${valEnd.x} ${valEnd.y}`;

  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="w-full flex flex-col items-center">
      <h4 className="text-lg font-semibold text-white mb-2 text-center">
        {state} Crime Forecast
      </h4>
      <svg
        viewBox="0 0 500 280"
        className="w-full max-w-[560px] h-auto"
        role="img"
        aria-label={`${state} crime forecast gauge showing ${formatNumber(value)}`}
      >
        {/* Background track */}
        <path
          d={bgPath}
          fill="none"
          stroke="#1E293B"
          strokeWidth={strokeWidth}
          strokeLinecap="butt"
        />
        {/* Active progress arc */}
        <path
          d={valPath}
          fill="none"
          stroke={colorHex}
          strokeWidth={strokeWidth}
          strokeLinecap="butt"
          className="transition-all duration-500"
        />
        {/* Outer subtle ticks */}
        {ticks.map((t) => {
          const ang = Math.PI - t * Math.PI;
          const inner = {
            x: cx + (radius + strokeWidth / 2 + 2) * Math.cos(ang),
            y: cy - (radius + strokeWidth / 2 + 2) * Math.sin(ang),
          };
          const outer = {
            x: cx + (radius + strokeWidth / 2 + 10) * Math.cos(ang),
            y: cy - (radius + strokeWidth / 2 + 10) * Math.sin(ang),
          };
          const labelPt = {
            x: cx + (radius + strokeWidth / 2 + 26) * Math.cos(ang),
            y: cy - (radius + strokeWidth / 2 + 26) * Math.sin(ang),
          };
          const tickVal = Math.round(safeMax * t);
          return (
            <g key={t}>
              <line
                x1={inner.x}
                y1={inner.y}
                x2={outer.x}
                y2={outer.y}
                stroke="#64748B"
                strokeWidth="1.5"
              />
              <text
                x={labelPt.x}
                y={labelPt.y + 4}
                textAnchor="middle"
                fill="#94A3B8"
                fontSize="11"
                fontFamily="JetBrains Mono, monospace"
              >
                {tickVal >= 1000 ? `${Math.round(tickVal / 1000)}k` : tickVal}
              </text>
            </g>
          );
        })}

        {/* Central readout */}
        <text
          x={cx}
          y={cy - 18}
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="40"
          fontWeight="800"
          fontFamily="JetBrains Mono, monospace"
        >
          {formatNumber(value)}
        </text>
        <text
          x={cx}
          y={cy + 14}
          textAnchor="middle"
          fill="#94A3B8"
          fontSize="13"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          Projected IPC Crimes
        </text>
      </svg>
    </div>
  );
}

export const PredictionView: React.FC<PredictionViewProps> = ({ stateData }) => {
  const states = useMemo(
    () => stateData.rows.map((r) => r.States_UT).sort((a, b) => a.localeCompare(b)),
    [stateData]
  );

  const latestYear = stateData.years[stateData.years.length - 1] ?? '2022';
  const [selectedState, setSelectedState] = useState<string>(states[0] ?? 'A&N Islands');
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [result, setResult] = useState<PredictionResult | null>(null);

  const handlePredict = () => {
    const row = stateData.rows.find((r) => r.States_UT === selectedState);
    if (!row) return;
    const baseCrime = Number(row.values[latestYear] ?? 0);
    const growthRate = 0.03;
    const yearsDiff = selectedYear - Number(latestYear);
    const predicted = Math.floor(baseCrime * Math.pow(1 + growthRate, yearsDiff));

    let risk: 'Low' | 'Medium' | 'High' = 'High';
    let colorHex = '#EF4444';
    let textClass = 'text-red-400';
    let badgeBgClass = 'bg-red-500/12 border-red-500/35 text-red-200';

    if (predicted < 100000) {
      risk = 'Low';
      colorHex = '#22C55E';
      textClass = 'text-emerald-400';
      badgeBgClass = 'bg-emerald-500/12 border-emerald-500/35 text-emerald-200';
    } else if (predicted < 500000) {
      risk = 'Medium';
      colorHex = '#F59E0B';
      textClass = 'text-amber-400';
      badgeBgClass = 'bg-amber-500/12 border-amber-500/35 text-amber-200';
    }

    setResult({
      state: selectedState,
      year: selectedYear,
      baseCrime,
      baseYear: latestYear,
      predicted,
      risk,
      colorHex,
      textClass,
      badgeBgClass,
    });
  };

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-white">State Crime Prediction</h2>

      <div className="rounded-2xl bg-[#0F172A]/70 border border-slate-800 p-6 space-y-6 max-w-3xl">
        <div>
          <label
            htmlFor="predict-state"
            className="block text-sm font-semibold text-slate-200 mb-2"
          >
            Select State
          </label>
          <select
            id="predict-state"
            value={selectedState}
            onChange={(e) => setSelectedState(e.target.value)}
            className="w-full bg-[#1F2937] border-2 border-[#8B5CF6] rounded-xl text-white px-4 py-3 text-base outline-none focus:ring-2 focus:ring-violet-500/40 cursor-pointer"
          >
            {states.map((st) => (
              <option key={st} value={st} className="bg-[#111827] text-white">
                {st}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="predict-year" className="text-sm font-semibold text-slate-200">
              Select Future Year
            </label>
            <span className="font-mono tabular-nums text-base font-bold text-violet-300">
              {selectedYear}
            </span>
          </div>
          <input
            id="predict-year"
            type="range"
            min={2023}
            max={2035}
            step={1}
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="cv-slider w-full"
          />
          <div className="flex justify-between text-xs text-slate-400 font-mono tabular-nums mt-1.5">
            <span>2023</span>
            <span>2029</span>
            <span>2035</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handlePredict}
          className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl text-sm font-bold text-white bg-gradient-to-br from-[#7C3AED] to-[#A855F7] hover:from-[#8B5CF6] hover:to-[#C084FC] shadow-lg shadow-violet-800/35 transition-all cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>Predict Crimes</span>
        </button>
      </div>

      {result && (
        <div className="space-y-5">
          <div className="rounded-xl bg-emerald-500/12 border border-emerald-500/35 px-5 py-4 flex items-center gap-3 text-emerald-200">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <p className="text-base font-medium font-mono tabular-nums">
              Predicted Crimes in {result.state} ({result.year}) : {formatNumber(result.predicted)}
            </p>
          </div>

          <div className="rounded-2xl bg-[#0F172A]/70 border border-slate-800 p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <h3 className={`text-2xl sm:text-3xl font-bold ${result.textClass}`}>
                Risk Level : {result.risk}
              </h3>
              <p className="text-xs text-slate-400 font-mono tabular-nums">
                Baseline ({result.baseYear}): {formatNumber(result.baseCrime)} · Annual Growth: 3%
              </p>
            </div>

            <CrimeGaugeChart
              state={result.state}
              value={result.predicted}
              maxValue={result.predicted * 1.5}
              colorHex={result.colorHex}
            />
          </div>

          <div className={`rounded-xl border px-5 py-4 flex items-center gap-3 ${result.badgeBgClass}`}>
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <p className="text-sm sm:text-base font-medium">
              {result.state} is predicted to have {result.risk.toLowerCase()} crime risk in{' '}
              {result.year}.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
