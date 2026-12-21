import { useState } from 'react';
import { Download, Menu } from 'lucide-react';
import initialNationalRaw from './data/nationalCrimeData.json';
import initialStateRaw from './data/stateCrimeData.json';
import { AdminPanelView } from './components/AdminPanelView';
import { AnalyticsView } from './components/AnalyticsView';
import { DashboardView } from './components/DashboardView';
import { ForecastingView } from './components/ForecastingView';
import { HeatmapView } from './components/HeatmapView';
import { LoginView } from './components/LoginView';
import { PredictionView } from './components/PredictionView';
import { Sidebar } from './components/Sidebar';
import type {
  GenericRow,
  ModuleId,
  NationalCrimeRecord,
  StateCrimeDataset,
} from './types/crime';
import { deduplicateRows, downloadCsv } from './utils/dataHelpers';

const INITIAL_NATIONAL = initialNationalRaw as NationalCrimeRecord[];
const INITIAL_STATE = initialStateRaw as StateCrimeDataset;

export default function App() {
  const [loggedIn, setLoggedIn] = useState<boolean>(false);
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [nationalData, setNationalData] = useState<NationalCrimeRecord[]>(INITIAL_NATIONAL);

  const handleMergeDataset = (newRows: GenericRow[]): number => {
    const combined = [...nationalData, ...(newRows as NationalCrimeRecord[])];
    const { unique } = deduplicateRows(combined);
    const added = Math.max(0, unique.length - nationalData.length);
    setNationalData(unique);
    return added;
  };

  if (!loggedIn) {
    return <LoginView onLoginSuccess={() => setLoggedIn(true)} />;
  }

  return (
    <div className="min-h-screen w-full bg-[#0B1120] text-[#F8FAFC] flex">
      <Sidebar
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        onLogout={() => {
          setLoggedIn(false);
          setMobileMenuOpen(false);
        }}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <main className="flex-1 min-w-0 px-5 sm:px-8 lg:px-10 py-6 sm:py-8">
        <div className="max-w-[1400px] mx-auto space-y-8">
          {/* Header matching original app */}
          <header className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg bg-[#1F2937] text-white hover:bg-[#7C3AED] transition-colors cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-tight text-white">
              AI Crime Intelligence Portal
            </h1>
          </header>

          {/* Active module view */}
          <div>
            {activeModule === 'dashboard' && <DashboardView nationalData={nationalData} />}
            {activeModule === 'prediction' && <PredictionView stateData={INITIAL_STATE} />}
            {activeModule === 'analytics' && <AnalyticsView nationalData={nationalData} />}
            {activeModule === 'forecasting' && <ForecastingView nationalData={nationalData} />}
            {activeModule === 'heatmap' && <HeatmapView stateData={INITIAL_STATE} />}
            {activeModule === 'admin' && (
              <AdminPanelView
                nationalData={nationalData}
                onMergeDataset={handleMergeDataset}
              />
            )}
          </div>

          {/* Global bottom Download Dataset section matching original app */}
          <footer className="pt-4">
            <div className="h-px bg-slate-800 mb-6" />
            <button
              type="button"
              onClick={() => downloadCsv(nationalData, 'crime_data.csv')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white bg-gradient-to-br from-[#7C3AED] to-[#A855F7] hover:from-[#8B5CF6] hover:to-[#C084FC] shadow-lg shadow-violet-900/35 transition-all cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download Dataset</span>
            </button>
          </footer>
        </div>
      </main>
    </div>
  );
}
