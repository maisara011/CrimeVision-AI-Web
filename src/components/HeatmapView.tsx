import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { Layers, RotateCcw } from 'lucide-react';
import indiaTopoRaw from '../data/indiaStatesTopo.json';
import type { StateCrimeDataset } from '../types/crime';
import {
  CHOROPLETH_SCALE,
  formatNumber,
  getChoroplethColor,
  getStateCrimeMapForYear,
} from '../utils/dataHelpers';

interface HeatmapViewProps {
  stateData: StateCrimeDataset;
}

interface StateFeatureProps {
  st_nm: string;
  st_code: string;
}

type BasemapMode = 'dark-tiles' | 'vector-only' | 'osm-street';

const TILE_CONFIG: Record<Exclude<BasemapMode, 'vector-only'>, { url: string; attribution: string }> = {
  'dark-tiles': {
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
  },
  'osm-street': {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  },
};

export const HeatmapView: React.FC<HeatmapViewProps> = ({ stateData }) => {
  const defaultYear = stateData.years[stateData.years.length - 1] ?? '2022';
  const [selectedYear, setSelectedYear] = useState<string>(defaultYear);
  const [basemap, setBasemap] = useState<BasemapMode>('dark-tiles');
  const [hoveredState, setHoveredState] = useState<{
    name: string;
    crime: number | null;
  } | null>(null);
  const [selectedState, setSelectedState] = useState<string | null>(null);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const geoLayerRef = useRef<L.GeoJSON | null>(null);
  const initialBoundsRef = useRef<L.LatLngBounds | null>(null);

  const indiaGeoJson = useMemo(() => {
    const topo = indiaTopoRaw as unknown as Topology<{
      states: GeometryCollection<StateFeatureProps>;
    }>;
    return feature(topo, topo.objects.states) as FeatureCollection<Geometry, StateFeatureProps>;
  }, []);

  const { crimeByGeoName, minCrime, maxCrime } = useMemo(() => {
    const mapped = getStateCrimeMapForYear(stateData.rows, selectedYear);
    const values = Object.values(mapped)
      .map((entry) => entry.value)
      .filter((v): v is number => v !== null && Number.isFinite(v));
    return {
      crimeByGeoName: mapped,
      minCrime: values.length ? Math.min(...values) : 0,
      maxCrime: values.length ? Math.max(...values) : 1,
    };
  }, [stateData, selectedYear]);

  const selectedStateTrend = useMemo(() => {
    if (!selectedState) return null;
    const mappedEntry = crimeByGeoName[selectedState];
    const row = stateData.rows.find(
      (r) =>
        r.States_UT === selectedState ||
        (mappedEntry && r.States_UT === mappedEntry.originalName)
    );
    return {
      displayName: selectedState,
      currentValue: mappedEntry?.value ?? null,
      history: row
        ? stateData.years.map((y) => ({ year: y, value: row.values[y] ?? null }))
        : null,
    };
  }, [selectedState, crimeByGeoName, stateData]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [22.5, 80.5],
      zoom: 5,
      minZoom: 4,
      maxZoom: 10,
      zoomControl: true,
      scrollWheelZoom: true,
      worldCopyJump: false,
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      geoLayerRef.current = null;
    };
  }, []);

  // Update basemap tile layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
      tileLayerRef.current = null;
    }

    if (basemap !== 'vector-only') {
      const cfg = TILE_CONFIG[basemap];
      tileLayerRef.current = L.tileLayer(cfg.url, {
        attribution: cfg.attribution,
        subdomains: 'abcd',
        maxZoom: 18,
        opacity: basemap === 'osm-street' ? 0.65 : 0.9,
      }).addTo(map);
      tileLayerRef.current.bringToBack();
    }
  }, [basemap]);

  // Update India states GeoJSON choropleth layer whenever year or data changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (geoLayerRef.current) {
      map.removeLayer(geoLayerRef.current);
      geoLayerRef.current = null;
    }

    const layer = L.geoJSON(indiaGeoJson, {
      style: (feat) => {
        const geoName = feat?.properties?.st_nm ?? '';
        const info = crimeByGeoName[geoName];
        const value = info?.value ?? null;
        const fillColor = getChoroplethColor(value, minCrime, maxCrime);
        const isSelected = selectedState === geoName;

        return {
          fillColor,
          fillOpacity: basemap === 'vector-only' ? 0.96 : basemap === 'osm-street' ? 0.72 : 0.84,
          color: isSelected ? '#C084FC' : basemap === 'vector-only' ? '#0B1120' : '#0F172A',
          weight: isSelected ? 2.5 : 1,
          opacity: 0.95,
        };
      },
      onEachFeature: (feat, polyLayer) => {
        const geoName = feat.properties?.st_nm ?? 'Unknown';
        const info = crimeByGeoName[geoName];
        const value = info?.value ?? null;
        const displayCrime =
          value !== null
            ? formatNumber(value)
            : geoName === 'Ladakh'
            ? 'Combined with J&K (pre-2019 NCRB)'
            : geoName === 'Telangana'
            ? 'Not separately listed in source sheet'
            : 'No data';

        polyLayer.bindTooltip(
          `<div style="min-width:150px">
            <div style="font-weight:700;font-size:13px;color:#fff;margin-bottom:3px">${geoName}</div>
            <div style="font-size:12px;color:#CBD5E1">
              Total Crimes (${selectedYear}): <span style="font-family:JetBrains Mono,monospace;font-weight:700;color:#fca5a5">${displayCrime}</span>
            </div>
          </div>`,
          {
            sticky: true,
            className: 'crime-map-tooltip',
            direction: 'top',
            offset: [0, -6],
          }
        );

        polyLayer.on({
          mouseover: (ev) => {
            const target = ev.target as L.Path;
            target.setStyle({
              weight: 2.2,
              color: '#F8FAFC',
              fillOpacity: 0.95,
            });
            target.bringToFront();
            setHoveredState({ name: geoName, crime: value });
          },
          mouseout: (ev) => {
            layer.resetStyle(ev.target as L.Path);
            setHoveredState(null);
          },
          click: () => {
            setSelectedState(geoName);
          },
        });
      },
    }).addTo(map);

    geoLayerRef.current = layer;

    if (!initialBoundsRef.current) {
      const bounds = layer.getBounds();
      initialBoundsRef.current = bounds;
      map.fitBounds(bounds, { padding: [18, 18] });
    }
  }, [indiaGeoJson, crimeByGeoName, minCrime, maxCrime, selectedYear, basemap, selectedState]);

  const handleResetView = () => {
    if (mapRef.current && initialBoundsRef.current) {
      mapRef.current.fitBounds(initialBoundsRef.current, { padding: [18, 18] });
    }
  };

  const gradientCss = `linear-gradient(to top, ${CHOROPLETH_SCALE.join(', ')})`;

  return (
    <div className="space-y-5">
      <h2 className="text-3xl font-bold text-white">India Crime Hotspot Map</h2>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="w-full md:max-w-xs">
          <label
            htmlFor="heatmap-year"
            className="block text-sm font-semibold text-slate-200 mb-2"
          >
            Select Year
          </label>
          <select
            id="heatmap-year"
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="w-full bg-[#1F2937] border-2 border-[#8B5CF6] rounded-xl text-white px-4 py-3 text-base outline-none focus:ring-2 focus:ring-violet-500/40 cursor-pointer"
          >
            {stateData.years.map((yr) => (
              <option key={yr} value={yr} className="bg-[#111827] text-white">
                {yr}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#111827] border border-slate-700/70">
            <Layers className="w-4 h-4 text-violet-400 ml-2 mr-1 hidden sm:block" />
            <button
              type="button"
              onClick={() => setBasemap('dark-tiles')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                basemap === 'dark-tiles'
                  ? 'bg-[#7C3AED] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Dark Map
            </button>
            <button
              type="button"
              onClick={() => setBasemap('osm-street')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                basemap === 'osm-street'
                  ? 'bg-[#7C3AED] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Street Map
            </button>
            <button
              type="button"
              onClick={() => setBasemap('vector-only')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                basemap === 'vector-only'
                  ? 'bg-[#7C3AED] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Choropleth Only
            </button>
          </div>

          <button
            type="button"
            onClick={handleResetView}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-[#1F2937] border border-slate-700 hover:border-violet-500 text-slate-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset View</span>
          </button>
        </div>
      </div>

      {/* Real Interactive India Choropleth Map */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-[#0B1120] shadow-2xl shadow-black/40">
        <div
          ref={mapContainerRef}
          className="crime-leaflet-map w-full h-[640px] sm:h-[700px] z-0"
          aria-label="Interactive real map of India showing state-wise total IPC crime cases"
        />

        {/* Exact vertical colorbar matching original Plotly choropleth */}
        <div className="pointer-events-none absolute right-4 bottom-8 z-[400] bg-[#0B1120]/90 backdrop-blur-xs border border-slate-700/80 rounded-xl px-3.5 py-3 flex flex-col items-center gap-2 shadow-xl">
          <span className="text-[11px] font-semibold text-slate-200 text-center leading-tight max-w-[82px]">
            Total Crime Cases
          </span>
          <div className="flex items-stretch gap-2 h-[180px]">
            <div
              className="w-4 rounded-sm border border-slate-600/60"
              style={{ background: gradientCss }}
            />
            <div className="flex flex-col justify-between text-[11px] font-mono tabular-nums text-slate-300">
              <span>{formatNumber(maxCrime)}</span>
              <span>{formatNumber(minCrime + (maxCrime - minCrime) * 0.75)}</span>
              <span>{formatNumber(minCrime + (maxCrime - minCrime) * 0.5)}</span>
              <span>{formatNumber(minCrime + (maxCrime - minCrime) * 0.25)}</span>
              <span>{formatNumber(minCrime)}</span>
            </div>
          </div>
        </div>

        {/* Live hovered state readout */}
        {hoveredState && (
          <div className="pointer-events-none absolute left-14 top-4 z-[400] bg-[#0B1120]/92 backdrop-blur-xs border border-violet-500/40 rounded-xl px-4 py-2.5 shadow-xl">
            <p className="text-sm font-bold text-white">{hoveredState.name}</p>
            <p className="text-xs text-slate-300 font-mono tabular-nums">
              {selectedYear}:{' '}
              {hoveredState.crime !== null ? `${formatNumber(hoveredState.crime)} cases` : 'N/A'}
            </p>
          </div>
        )}
      </div>

      {/* Click-to-inspect State detail strip */}
      {selectedStateTrend && (
        <div className="rounded-xl bg-[#0F172A]/85 border border-slate-800 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-white">{selectedStateTrend.displayName}</p>
            <p className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
              {selectedYear} Total IPC Crimes:{' '}
              {selectedStateTrend.currentValue !== null
                ? formatNumber(selectedStateTrend.currentValue)
                : 'Not separately reported in source NCRB table'}
            </p>
          </div>
          {selectedStateTrend.history && (
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums">
              {selectedStateTrend.history.slice(-4).map((h) => (
                <div key={h.year} className="text-right">
                  <div className="text-slate-400">{h.year}</div>
                  <div className="text-violet-300 font-semibold">
                    {h.value !== null ? formatNumber(h.value) : '—'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Exact original disclaimer note */}
      <p className="text-xs leading-relaxed text-[#A0AEC0]">
        <strong className="text-slate-200">Note:</strong> This visualization uses NCRB state-wise
        crime statistics with publicly available administrative boundary data. Minor differences
        from the latest official map may exist due to boundary dataset updates and historical state
        reorganization.
      </p>
    </div>
  );
};
