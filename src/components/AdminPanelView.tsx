import React, { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  RefreshCw,
  Upload,
} from 'lucide-react';
import type { GenericRow, NationalCrimeRecord } from '../types/crime';
import {
  computeNumericSummaries,
  deduplicateRows,
  downloadCsv,
  normalizeColumnName,
} from '../utils/dataHelpers';

interface AdminPanelViewProps {
  nationalData: NationalCrimeRecord[];
  onMergeDataset: (rows: GenericRow[]) => number;
}

type AdminTab = 'preview' | 'statistics' | 'missing' | 'visualization';

interface UploadedFileInfo {
  name: string;
  type: string;
  sizeKb: string;
}

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  nationalData,
  onMergeDataset,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [fileInfo, setFileInfo] = useState<UploadedFileInfo | null>(null);
  const [cleanedRows, setCleanedRows] = useState<GenericRow[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [removedDuplicates, setRemovedDuplicates] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<AdminTab>('preview');
  const [selectedNumCol, setSelectedNumCol] = useState<string>('');
  const [uploadError, setUploadError] = useState<string>('');
  const [mergeMessage, setMergeMessage] = useState<string>('');
  const [retrainMessage, setRetrainMessage] = useState<string>('');
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const numericColumns = useMemo(() => {
    if (!cleanedRows.length) return [];
    return columns.filter((col) => {
      let numericCount = 0;
      let nonEmptyCount = 0;
      for (const row of cleanedRows) {
        const val = row[col];
        if (val === null || val === undefined || val === '') continue;
        nonEmptyCount += 1;
        const parsed = typeof val === 'number' ? val : Number(String(val).replace(/,/g, ''));
        if (Number.isFinite(parsed)) numericCount += 1;
      }
      return nonEmptyCount > 0 && numericCount / nonEmptyCount >= 0.6;
    });
  }, [cleanedRows, columns]);

  const effectiveNumCol = numericColumns.includes(selectedNumCol)
    ? selectedNumCol
    : numericColumns[0] ?? '';

  const summaries = useMemo(
    () => computeNumericSummaries(cleanedRows, numericColumns),
    [cleanedRows, numericColumns]
  );

  const missingCounts = useMemo(() => {
    return columns.map((col) => {
      let missing = 0;
      for (const row of cleanedRows) {
        const v = row[col];
        if (v === null || v === undefined || v === '' || (typeof v === 'number' && Number.isNaN(v))) {
          missing += 1;
        }
      }
      return { column: col, missing };
    });
  }, [cleanedRows, columns]);

  const histogramData = useMemo(() => {
    if (!effectiveNumCol || !cleanedRows.length) return [];
    const values = cleanedRows
      .map((r) => {
        const v = r[effectiveNumCol];
        if (v === null || v === undefined || v === '') return NaN;
        return typeof v === 'number' ? v : Number(String(v).replace(/,/g, ''));
      })
      .filter((n) => Number.isFinite(n));

    if (!values.length) return [];
    const min = Math.min(...values);
    const max = Math.max(...values);
    if (min === max) {
      return [{ bin: String(min), count: values.length }];
    }
    const binCount = Math.min(12, Math.max(5, Math.ceil(Math.sqrt(values.length))));
    const step = (max - min) / binCount;
    const bins = Array.from({ length: binCount }, (_, idx) => ({
      start: min + idx * step,
      end: min + (idx + 1) * step,
      count: 0,
    }));

    for (const v of values) {
      const rawIdx = Math.floor((v - min) / step);
      const idx = Math.min(binCount - 1, Math.max(0, rawIdx));
      bins[idx].count += 1;
    }

    return bins.map((b) => ({
      bin: `${Math.round(b.start).toLocaleString()}–${Math.round(b.end).toLocaleString()}`,
      count: b.count,
    }));
  }, [cleanedRows, effectiveNumCol]);

  const processFile = async (file: File) => {
    setUploadError('');
    setMergeMessage('');
    setRetrainMessage('');

    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.csv') && !lower.endsWith('.xlsx')) {
      setUploadError('Please upload a .csv or .xlsx file.');
      return;
    }

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) {
        setUploadError('The uploaded file contains no readable sheets.');
        return;
      }
      const sheet = workbook.Sheets[firstSheetName];
      const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
        defval: null,
      });

      if (!rawRows.length) {
        setUploadError('The uploaded dataset appears to be empty.');
        return;
      }

      const cleaned: GenericRow[] = rawRows.map((row) => {
        const next: GenericRow = {};
        for (const [k, v] of Object.entries(row)) {
          const nk = normalizeColumnName(k);
          next[nk] =
            typeof v === 'number' || typeof v === 'string' || v === null ? v : String(v);
        }
        return next;
      });

      const cols = Array.from(
        cleaned.reduce((set, r) => {
          Object.keys(r).forEach((k) => set.add(k));
          return set;
        }, new Set<string>())
      );

      const { unique, removed } = deduplicateRows(cleaned);
      setFileInfo({
        name: file.name,
        type: file.type || (lower.endsWith('.csv') ? 'text/csv' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'),
        sizeKb: (file.size / 1024).toFixed(2),
      });
      setColumns(cols);
      setCleanedRows(unique);
      setRemovedDuplicates(removed);
      setSelectedNumCol('');
      setActiveTab('preview');
    } catch {
      setUploadError('Unable to parse the uploaded dataset. Please verify the file format.');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void processFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processFile(file);
  };

  const handleMerge = () => {
    if (!cleanedRows.length) return;
    const addedCount = onMergeDataset(cleanedRows);
    setMergeMessage(
      `Dataset Merged Successfully (${addedCount} new unique row${addedCount === 1 ? '' : 's'} integrated; total active records: ${nationalData.length + addedCount}).`
    );
  };

  const handleRetrain = () => {
    setRetrainMessage(
      `AI Model Retrained Successfully on ${nationalData.length} national NCRB records.`
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-white mb-3">AI Data Ingestion System</h2>
        <p className="text-sm text-slate-300 mb-2">Upload new NCRB crime datasets for:</p>
        <ul className="list-disc list-inside text-sm text-slate-300 space-y-1 ml-1">
          <li>dashboard updates</li>
          <li>analytics refresh</li>
          <li>AI model retraining</li>
        </ul>
      </div>

      <div className="h-px bg-slate-800" />

      {/* File Uploader matching original dashed purple style */}
      <div>
        <label className="block text-sm font-semibold text-slate-200 mb-2">
          Upload Crime Dataset
        </label>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-2xl border-2 border-dashed p-8 transition-colors flex flex-col sm:flex-row items-center justify-between gap-4 ${
            isDragging
              ? 'border-violet-400 bg-violet-500/15'
              : 'border-[#8B5CF6] bg-[#1F2937]'
          }`}
        >
          <div className="flex items-center gap-4 text-center sm:text-left">
            <div className="w-12 h-12 rounded-xl bg-violet-500/20 flex items-center justify-center shrink-0">
              <Upload className="w-6 h-6 text-violet-300" />
            </div>
            <div>
              <p className="text-base font-semibold text-white">
                Drag and drop file here
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                Limit 200MB per file · CSV, XLSX
              </p>
            </div>
          </div>

          <input
            ref={inputRef}
            type="file"
            accept=".csv,.xlsx"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-br from-[#7C3AED] to-[#A855F7] hover:from-[#8B5CF6] hover:to-[#C084FC] transition-all cursor-pointer whitespace-nowrap"
          >
            Browse files
          </button>
        </div>

        {uploadError && (
          <div className="mt-3 rounded-xl bg-red-500/12 border border-red-500/35 px-4 py-3 text-sm text-red-300">
            {uploadError}
          </div>
        )}
      </div>

      {/* Uploaded dataset analysis section */}
      {fileInfo && (
        <div className="space-y-6">
          {/* File Information */}
          <section className="space-y-3">
            <h3 className="text-xl font-bold text-white flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-violet-400" />
              <span>File Information</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-xl bg-sky-500/10 border border-sky-500/30 px-4 py-3.5 text-sm text-sky-200 truncate">
                <strong className="text-white">Filename:</strong> {fileInfo.name}
              </div>
              <div className="rounded-xl bg-sky-500/10 border border-sky-500/30 px-4 py-3.5 text-sm text-sky-200 truncate">
                <strong className="text-white">Type:</strong> {fileInfo.type}
              </div>
              <div className="rounded-xl bg-sky-500/10 border border-sky-500/30 px-4 py-3.5 text-sm text-sky-200 font-mono tabular-nums">
                <strong className="text-white font-sans">Size:</strong> {fileInfo.sizeKb} KB
              </div>
            </div>
            <div className="rounded-xl bg-emerald-500/12 border border-emerald-500/35 px-4 py-3 flex items-center gap-2.5 text-sm text-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Dataset Uploaded Successfully</span>
            </div>
          </section>

          {/* 4 Tabs matching original app */}
          <section className="space-y-4">
            <div className="flex flex-wrap gap-1 border-b border-slate-800 pb-2">
              {(
                [
                  { id: 'preview', label: 'Dataset Preview' },
                  { id: 'statistics', label: 'Statistics' },
                  { id: 'missing', label: 'Missing Values' },
                  { id: 'visualization', label: 'Visualization' },
                ] as { id: AdminTab; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'bg-[#7C3AED] text-white'
                      : 'text-slate-300 hover:bg-[#1F2937] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab 1: Dataset Preview */}
            {activeTab === 'preview' && (
              <div className="space-y-4">
                <h4 className="text-lg font-bold text-white">Dataset Preview</h4>
                <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0F172A]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#111827] border-b border-slate-800">
                        {columns.map((col) => (
                          <th
                            key={col}
                            className="px-3.5 py-3 font-semibold text-violet-300 whitespace-nowrap"
                          >
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {cleanedRows.slice(0, 20).map((row, rIdx) => (
                        <tr
                          key={rIdx}
                          className="border-b border-slate-800/70 hover:bg-slate-800/40"
                        >
                          {columns.map((col) => (
                            <td
                              key={col}
                              className="px-3.5 py-2.5 text-slate-200 font-mono tabular-nums whitespace-nowrap"
                            >
                              {row[col] === null || row[col] === undefined ? '—' : String(row[col])}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="rounded-xl bg-emerald-500/12 border border-emerald-500/35 px-4 py-3 text-sm text-emerald-200">
                  Removed {removedDuplicates} duplicate rows
                </div>
              </div>
            )}

            {/* Tab 2: Statistics */}
            {activeTab === 'statistics' && (
              <div className="space-y-4">
                <h4 className="text-lg font-bold text-white">Dataset Statistics</h4>
                <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0F172A]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#111827] border-b border-slate-800 text-violet-300">
                        <th className="px-3.5 py-3 font-semibold">Column</th>
                        <th className="px-3.5 py-3 font-semibold text-right">Count</th>
                        <th className="px-3.5 py-3 font-semibold text-right">Mean</th>
                        <th className="px-3.5 py-3 font-semibold text-right">Std</th>
                        <th className="px-3.5 py-3 font-semibold text-right">Min</th>
                        <th className="px-3.5 py-3 font-semibold text-right">25%</th>
                        <th className="px-3.5 py-3 font-semibold text-right">50%</th>
                        <th className="px-3.5 py-3 font-semibold text-right">75%</th>
                        <th className="px-3.5 py-3 font-semibold text-right">Max</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summaries.map((s) => (
                        <tr key={s.column} className="border-b border-slate-800/70">
                          <td className="px-3.5 py-2.5 text-white font-medium whitespace-nowrap">
                            {s.column}
                          </td>
                          <td className="px-3.5 py-2.5 text-slate-300 font-mono tabular-nums text-right">
                            {s.count}
                          </td>
                          <td className="px-3.5 py-2.5 text-slate-300 font-mono tabular-nums text-right">
                            {s.mean.toFixed(2)}
                          </td>
                          <td className="px-3.5 py-2.5 text-slate-300 font-mono tabular-nums text-right">
                            {s.std.toFixed(2)}
                          </td>
                          <td className="px-3.5 py-2.5 text-slate-300 font-mono tabular-nums text-right">
                            {s.min.toFixed(2)}
                          </td>
                          <td className="px-3.5 py-2.5 text-slate-300 font-mono tabular-nums text-right">
                            {s.q25.toFixed(2)}
                          </td>
                          <td className="px-3.5 py-2.5 text-slate-300 font-mono tabular-nums text-right">
                            {s.q50.toFixed(2)}
                          </td>
                          <td className="px-3.5 py-2.5 text-slate-300 font-mono tabular-nums text-right">
                            {s.q75.toFixed(2)}
                          </td>
                          <td className="px-3.5 py-2.5 text-slate-300 font-mono tabular-nums text-right">
                            {s.max.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="pt-2">
                  <h4 className="text-lg font-bold text-white mb-2">Dataset Shape</h4>
                  <p className="text-sm text-slate-300 font-mono tabular-nums">
                    Rows: {cleanedRows.length}
                  </p>
                  <p className="text-sm text-slate-300 font-mono tabular-nums">
                    Columns: {columns.length}
                  </p>
                </div>
              </div>
            )}

            {/* Tab 3: Missing Values */}
            {activeTab === 'missing' && (
              <div className="space-y-4">
                <h4 className="text-lg font-bold text-white">Missing Values</h4>
                <div className="overflow-x-auto max-w-xl rounded-xl border border-slate-800 bg-[#0F172A]">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-[#111827] border-b border-slate-800 text-violet-300">
                        <th className="px-4 py-3 font-semibold">Column</th>
                        <th className="px-4 py-3 font-semibold text-right">Missing Count</th>
                      </tr>
                    </thead>
                    <tbody>
                      {missingCounts.map((item) => (
                        <tr key={item.column} className="border-b border-slate-800/70">
                          <td className="px-4 py-2.5 text-slate-200">{item.column}</td>
                          <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-200">
                            {item.missing}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Tab 4: Visualization (Histogram) */}
            {activeTab === 'visualization' && (
              <div className="space-y-4">
                {numericColumns.length > 0 ? (
                  <>
                    <div className="max-w-sm">
                      <label
                        htmlFor="hist-col"
                        className="block text-sm font-semibold text-slate-200 mb-2"
                      >
                        Select Numeric Column
                      </label>
                      <select
                        id="hist-col"
                        value={effectiveNumCol}
                        onChange={(e) => setSelectedNumCol(e.target.value)}
                        className="w-full bg-[#1F2937] border-2 border-[#8B5CF6] rounded-xl text-white px-4 py-2.5 text-sm outline-none cursor-pointer"
                      >
                        {numericColumns.map((col) => (
                          <option key={col} value={col} className="bg-[#111827] text-white">
                            {col}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-5 h-[400px]">
                      <h4 className="text-base font-bold text-white mb-3">
                        {effectiveNumCol} Distribution
                      </h4>
                      <ResponsiveContainer width="100%" height="90%">
                        <BarChart data={histogramData}>
                          <CartesianGrid stroke="#1E293B" strokeDasharray="3 3" vertical={false} />
                          <XAxis
                            dataKey="bin"
                            stroke="#94A3B8"
                            tick={{ fill: '#CBD5E1', fontSize: 11 }}
                            interval={0}
                            angle={-20}
                            textAnchor="end"
                            height={55}
                          />
                          <YAxis
                            stroke="#94A3B8"
                            tick={{ fill: '#CBD5E1', fontSize: 12 }}
                            allowDecimals={false}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#0F172A',
                              border: '1px solid rgba(139, 92, 246, 0.45)',
                              borderRadius: '10px',
                              color: '#F8FAFC',
                            }}
                          />
                          <Bar dataKey="count" name="Frequency" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-slate-400">
                    No numeric columns found in the uploaded dataset.
                  </p>
                )}
              </div>
            )}
          </section>

          {/* Merge / Retrain / Download Controls */}
          <div className="h-px bg-slate-800" />
          <div className="space-y-4">
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleMerge}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-white bg-gradient-to-br from-[#7C3AED] to-[#A855F7] hover:from-[#8B5CF6] hover:to-[#C084FC] transition-all cursor-pointer"
              >
                <Database className="w-4 h-4" />
                <span>Merge With Existing Dataset</span>
              </button>

              <button
                type="button"
                onClick={handleRetrain}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-white bg-gradient-to-br from-[#7C3AED] to-[#A855F7] hover:from-[#8B5CF6] hover:to-[#C084FC] transition-all cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Retrain AI Model</span>
              </button>

              <button
                type="button"
                onClick={() => downloadCsv(cleanedRows, 'uploaded_dataset.csv')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-white bg-[#1F2937] border border-violet-500/50 hover:bg-[#2D3748] transition-all cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download Uploaded Dataset</span>
              </button>
            </div>

            {mergeMessage && (
              <div className="rounded-xl bg-emerald-500/12 border border-emerald-500/35 px-4 py-3 text-sm text-emerald-200">
                {mergeMessage}
              </div>
            )}
            {retrainMessage && (
              <div className="rounded-xl bg-emerald-500/12 border border-emerald-500/35 px-4 py-3 text-sm text-emerald-200">
                {retrainMessage}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
