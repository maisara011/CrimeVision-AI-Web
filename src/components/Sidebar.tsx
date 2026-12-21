import React from 'react';
import {
  BarChart3,
  Bot,
  Home,
  LogOut,
  Map as MapIcon,
  Settings,
  Shield,
  TrendingUp,
  X,
} from 'lucide-react';
import type { ModuleId } from '../types/crime';

interface SidebarProps {
  activeModule: ModuleId;
  onSelectModule: (module: ModuleId) => void;
  onLogout: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: ModuleId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'prediction', label: 'AI Prediction', icon: Bot },
  { id: 'analytics', label: 'Crime Analytics', icon: BarChart3 },
  { id: 'forecasting', label: 'Forecasting', icon: TrendingUp },
  { id: 'heatmap', label: 'Heatmap', icon: MapIcon },
  { id: 'admin', label: 'Admin Panel', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeModule,
  onSelectModule,
  onLogout,
  mobileOpen,
  onCloseMobile,
}) => {
  const sidebarContent = (
    <div className="h-full flex flex-col bg-[#111827] border-r border-[#1F2937] px-4 py-5 select-none">
      <div className="flex items-start justify-between gap-2 px-1 mb-5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-violet-600/20 border border-violet-500/35 flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5 text-violet-400" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-white leading-tight whitespace-nowrap truncate">
              AI Crime Portal
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 whitespace-nowrap truncate">
              Crime Intelligence System
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="h-px bg-[#1F2937] mb-5" />

      <nav aria-label="Portal modules" className="flex-1 space-y-2.5">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeModule === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                onSelectModule(id);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[15px] font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-gradient-to-br from-[#7C3AED] to-[#A855F7] text-white shadow-lg shadow-violet-700/30 border border-[#A855F7]'
                  : 'bg-[#1F2937] text-[#F8FAFC] border border-[#374151] hover:bg-[#2D3748] hover:border-[#8B5CF6] hover:translate-x-1'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-violet-300'}`} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      <div className="h-px bg-[#1F2937] my-5" />

      <button
        type="button"
        onClick={onLogout}
        className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold text-white bg-gradient-to-br from-[#7C3AED] to-[#A855F7] hover:from-[#8B5CF6] hover:to-[#C084FC] shadow-lg shadow-violet-900/35 transition-all cursor-pointer"
      >
        <LogOut className="w-4 h-4 shrink-0" />
        <span>Logout</span>
      </button>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-[272px] shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[272px] max-w-[82vw] h-full z-10 shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
