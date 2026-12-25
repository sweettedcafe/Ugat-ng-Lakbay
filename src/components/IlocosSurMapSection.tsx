import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Compass,
  Eye,
  Layers,
  MapPin,
  Maximize2,
  MessageCircle,
  Navigation,
  Trees,
  Waves,
  X,
} from 'lucide-react';
import {
  getCoverageMapView,
  isCoverageRestricted,
} from '../lib/coverage';
import { isValidLatLng, safeFlyTo, safeFlyToBounds } from '../lib/leafletSafe';
import { getGoogleMapsDirectionsUrl } from '../lib/supabase';
import { DriveCategory, DriveEvent, ImpactSite } from '../types/advocacy';
import { ImageWithFallback } from './ImageWithFallback';

type MapFilter = 'All' | DriveCategory;
type BasemapStyle = 'voyager' | 'satellite' | 'topo';

interface MapPinItem {
  id: string;
  kind: 'event' | 'site';
  title: string;
  category: DriveCategory;
  municipality: string;
  statusLabel: string;
  isCompleted: boolean;
  latitude: number;
  longitude: number;
  imageUrl: string;
  beforeImageUrl?: string;
  metricsLine: string;
  rawEvent?: DriveEvent;
}

interface IlocosSurMapSectionProps {
  events: DriveEvent[];
  sites: ImpactSite[];
  activeMunicipalities?: string[];
  coverageLabel?: string;
  onRsvpEvent: (event: DriveEvent) => void;
  onOpenEventChat: (eventId: string) => void;
}

const BASEMAP_CONFIG: Record<
  BasemapStyle,
  {
    label: string;
    url: string;
    attribution: string;
    maxNativeZoom: number;
    maxZoom: number;
    className?: string;
  }
> = {
  voyager: {
    label: 'Modern',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri',
    maxNativeZoom: 18,
    maxZoom: 21,
    className: 'ugat-tiles-modern',
  },
  satellite: {
    label: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics',
    maxNativeZoom: 18,
    maxZoom: 21,
  },
  topo: {
    label: 'Streets',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    maxNativeZoom: 19,
    maxZoom: 21,
    className: 'ugat-tiles-streets',
  },
};

function createPinIcon(category: DriveCategory, isCompleted: boolean, isSelected: boolean) {
  const isCoastal = category === 'Coastal Cleanup';
  const fill = isCoastal ? '#0F766E' : '#1B4332';
  const accentRing = isSelected ? '#D8F3DC' : '#FFFFFF';
  const scale = isSelected ? 1.24 : 1;

  // Clean inline SVG glyphs matching coastal wave vs. tree/mangrove
  const glyph = isCoastal
    ? `<path d="M5.5 11.5c1.1-1.3 2.4-1.3 3.5 0s2.4 1.3 3.5 0 2.4-1.3 3.5 0M5.5 15c1.1-1.3 2.4-1.3 3.5 0s2.4 1.3 3.5 0 2.4-1.3 3.5 0" fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round"/>`
    : `<path d="M12 6.5l-4.2 5.4h2.5L8.2 15.8h7.6l-2.1-3.9h2.5L12 6.5zm0 9.3v2.5" fill="none" stroke="white" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`;

  const statusBadge = isCompleted
    ? `<circle cx="29" cy="9" r="5" fill="#D8F3DC" stroke="${fill}" stroke-width="1.6"/>`
    : '';

  const html = `
    <div class="ugat-map-pin-inner" style="width:38px;height:46px;transform:scale(${scale});position:relative;filter:drop-shadow(0 ${isSelected ? '8px 16px rgba(15,23,42,0.36)' : '4px 10px rgba(15,23,42,0.26)'});">
      ${isSelected ? `<div style="position:absolute;left:50%;bottom:2px;width:28px;height:10px;border-radius:9999px;background:rgba(15,118,110,0.32);transform:translateX(-50%);filter:blur(2px);"></div>` : ''}
      <svg viewBox="0 0 38 46" width="38" height="46" xmlns="http://www.w3.org/2000/svg">
        <path d="M19 2C9.9 2 3 8.9 3 17.6 3 28.4 17.4 42.6 18 43.2a1.4 1.4 0 0 0 2 0c.6-.6 15-14.8 15-25.6C35 8.9 28.1 2 19 2Z" fill="${fill}" stroke="${accentRing}" stroke-width="${isSelected ? '2.8' : '2.2'}"/>
        <g transform="translate(7, 5)">${glyph}</g>
        ${statusBadge}
      </svg>
    </div>
  `;

  return L.divIcon({
    className: 'ugat-map-pin',
    html,
    iconSize: [38, 46],
    iconAnchor: [19, 44],
    tooltipAnchor: [0, -40],
  });
}

export function IlocosSurMapSection({
  events,
  sites,
  activeMunicipalities = [],
  coverageLabel = 'Ilocos Sur',
  onRsvpEvent,
  onOpenEventChat,
}: IlocosSurMapSectionProps) {
  const [filter, setFilter] = useState<MapFilter>('All');
  const [basemap, setBasemap] = useState<BasemapStyle>('voyager');
  const [showLabels, setShowLabels] = useState(true);
  const [selectedPin, setSelectedPin] = useState<MapPinItem | null>(null);
  const [previewStage, setPreviewStage] = useState<'after' | 'before'>('after');

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const labelsLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const hasMountedCoverageRef = useRef(false);

  const pins = useMemo<MapPinItem[]>(() => {
    const eventPins: MapPinItem[] = events.map((evt) => ({
      id: `evt-${evt.id}`,
      kind: 'event',
      title: evt.title,
      category: evt.category,
      municipality: evt.municipality,
      statusLabel: evt.isCompleted ? 'Completed' : `Upcoming · ${evt.dateLabel}`,
      isCompleted: Boolean(evt.isCompleted),
      latitude: evt.latitude,
      longitude: evt.longitude,
      imageUrl: evt.afterImageUrl || evt.imageUrl,
      beforeImageUrl: evt.beforeImageUrl,
      metricsLine: evt.isCompleted
        ? `${evt.trashCollectedKg ?? 0} kg trash · ${evt.seedlingsPlanted ?? 0} seedlings`
        : `${Math.max(0, evt.totalSpots - evt.spotsTaken)} spots left · ${evt.location}`,
      rawEvent: evt,
    }));

    const sitePins: MapPinItem[] = sites.map((site) => ({
      id: `site-${site.id}`,
      kind: 'site',
      title: site.name,
      category: site.category,
      municipality: site.municipality,
      statusLabel: `Completed · ${site.completedDate}`,
      isCompleted: true,
      latitude: site.latitude,
      longitude: site.longitude,
      imageUrl: site.afterImageUrl,
      beforeImageUrl: site.beforeImageUrl,
      metricsLine: `${site.summaryMetric} · ${site.volunteersCount} volunteers`,
    }));

    const merged = [...eventPins, ...sitePins].filter((p) =>
      isValidLatLng(p.latitude, p.longitude)
    );
    return filter === 'All' ? merged : merged.filter((p) => p.category === filter);
  }, [events, sites, filter]);

  const upcomingCount = pins.filter((p) => !p.isCompleted).length;
  const completedCount = pins.filter((p) => p.isCompleted).length;

  useEffect(() => {
    if (selectedPin && !pins.some((p) => p.id === selectedPin.id)) {
      setSelectedPin(null);
    }
  }, [pins, selectedPin]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const initialView = getCoverageMapView(activeMunicipalities);
    const map = L.map(mapContainerRef.current, {
      center: initialView.center,
      zoom: initialView.zoom,
      scrollWheelZoom: false,
      zoomControl: false,
    });

    L.control.zoom({ position: 'topleft' }).addTo(map);

    const initialLayer = L.tileLayer(BASEMAP_CONFIG.voyager.url, {
      attribution: BASEMAP_CONFIG.voyager.attribution,
      maxZoom: BASEMAP_CONFIG.voyager.maxZoom,
      className: BASEMAP_CONFIG.voyager.className,
    }).addTo(map);

    map.on('click', () => setSelectedPin(null));

    tileLayerRef.current = initialLayer;
    markersLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    setTimeout(() => map.invalidateSize(), 150);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      tileLayerRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Switch basemap dynamically
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const cfg = BASEMAP_CONFIG[basemap];
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxNativeZoom: cfg.maxNativeZoom,
      maxZoom: cfg.maxZoom,
      className: cfg.className,
    }).addTo(map);
    tileLayerRef.current.bringToBack();
  }, [basemap]);

  // Show free Esri place labels over Satellite imagery
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (labelsLayerRef.current) {
      map.removeLayer(labelsLayerRef.current);
      labelsLayerRef.current = null;
    }
    if (basemap === 'satellite' && showLabels) {
      labelsLayerRef.current = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        { maxNativeZoom: 18, maxZoom: 21, opacity: 0.92 }
      ).addTo(map);
    }
  }, [basemap, showLabels]);

  // Render custom SVG markers
  useEffect(() => {
    const layer = markersLayerRef.current;
    const map = mapInstanceRef.current;
    if (!layer || !map) return;

    layer.clearLayers();
    pins.forEach((pin) => {
      const isSelected = selectedPin?.id === pin.id;
      const marker = L.marker([pin.latitude, pin.longitude], {
        icon: createPinIcon(pin.category, pin.isCompleted, isSelected),
        zIndexOffset: isSelected ? 600 : 0,
      });

      marker.bindTooltip(`${pin.title} · ${pin.municipality}`, {
        direction: 'top',
        className: 'ugat-pin-tooltip',
        offset: [0, -4],
      });

      marker.on('click', () => {
        setSelectedPin(pin);
        setPreviewStage('after');
        safeFlyTo(map, pin.latitude, pin.longitude, Math.max(map.getZoom(), 12), {
          duration: 0.65,
        });
      });

      marker.addTo(layer);
    });
  }, [pins, selectedPin?.id]);

  // Refocus map whenever admin changes coverage areas
  const activeCoverageKey = activeMunicipalities.join('|');
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Initial view is already set in L.map(...); avoid calling flyTo while layout is settling
    if (!hasMountedCoverageRef.current) {
      hasMountedCoverageRef.current = true;
      return;
    }

    const restricted = isCoverageRestricted(activeMunicipalities);
    if (pins.length > 0 && restricted) {
      safeFlyToBounds(
        map,
        pins.map((p) => [p.latitude, p.longitude] as [number, number]),
        { padding: [56, 56], maxZoom: 13, duration: 0.7 }
      );
      return;
    }

    const view = getCoverageMapView(activeMunicipalities);
    if (view.points.length > 1) {
      safeFlyToBounds(map, view.points, { padding: [56, 56], maxZoom: 12, duration: 0.7 });
    } else {
      safeFlyTo(map, view.center[0], view.center[1], view.zoom, { duration: 0.7 });
    }
  }, [activeCoverageKey]);

  const handleSelectFromList = (pin: MapPinItem) => {
    setSelectedPin(pin);
    setPreviewStage('after');
    safeFlyTo(mapInstanceRef.current, pin.latitude, pin.longitude, 13, {
      duration: 0.75,
    });
  };

  const handleFitAllPins = () => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (pins.length === 0) {
      const view = getCoverageMapView(activeMunicipalities);
      safeFlyTo(map, view.center[0], view.center[1], view.zoom, { duration: 0.7 });
      return;
    }
    safeFlyToBounds(
      map,
      pins.map((p) => [p.latitude, p.longitude] as [number, number]),
      { padding: [56, 56], maxZoom: 13, duration: 0.7 }
    );
  };

  const activePreviewImage =
    selectedPin && previewStage === 'before' && selectedPin.beforeImageUrl
      ? selectedPin.beforeImageUrl
      : selectedPin?.imageUrl ?? '';

  return (
    <section
      id="map"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 border-t border-slate-200/70"
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-7">
        <div className="max-w-2xl">
          <p className="text-xs sm:text-sm font-medium text-[#0F766E] mb-1.5">
            Interactive Coverage
          </p>
          <h2
            className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-[#1B4332]"
            style={{ textWrap: 'balance' }}
          >
            Explore {coverageLabel} on the map
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
            Switch between modern, free satellite, and street views. Pick any site in {coverageLabel} to fly across the area and get turn-by-turn directions.{' '}
            <a
              href="#suggested-areas"
              className="font-semibold text-[#0F766E] hover:text-[#1B4332] underline underline-offset-2"
            >
              See suggested priority areas
            </a>
          </p>
        </div>

        {/* Category filter tabs */}
        <div className="inline-flex flex-wrap sm:flex-nowrap items-center gap-1 p-1 rounded-xl bg-slate-100 self-start">
          {(['All', 'Coastal Cleanup', 'Tree/Mangrove Planting'] as MapFilter[]).map(
            (opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  setFilter(opt);
                  setSelectedPin(null);
                }}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === opt
                    ? 'bg-[#1B4332] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#1B4332]'
                }`}
              >
                {opt === 'All' ? 'All Locations' : opt}
              </button>
            )
          )}
        </div>
      </div>

      {/* Main Split Map Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-slate-200/90 bg-white shadow-sm">
        {/* Left Interactive Location Rail */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200/80 flex flex-col max-h-[300px] lg:max-h-[580px]">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2 bg-[#F8FAFC]">
            <div>
              <p className="text-xs font-semibold text-[#1B4332] flex items-center gap-1.5">
                <Compass className="w-4 h-4 text-[#0F766E]" />
                <span>{pins.length} locations in view</span>
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                {upcomingCount} upcoming · {completedCount} completed
              </p>
            </div>
            <button
              type="button"
              onClick={handleFitAllPins}
              className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-[#ECFDF3] text-[11px] font-semibold text-[#1B4332] inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Maximize2 className="w-3 h-3" />
              <span>{pins.length === 0 ? 'Center Area' : 'Fit All'}</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {pins.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <MapPin className="w-6 h-6 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-600">
                  No locations pinned in {coverageLabel} yet
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Drives and completed sites in {coverageLabel} will appear here once published.
                </p>
              </div>
            ) : (
            pins.map((pin) => {
              const isSelected = selectedPin?.id === pin.id;
              const isCoastal = pin.category === 'Coastal Cleanup';
              return (
                <button
                  key={pin.id}
                  type="button"
                  onClick={() => handleSelectFromList(pin)}
                  className={`w-full text-left px-5 py-3.5 flex items-start gap-3.5 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#ECFDF3]'
                      : 'hover:bg-slate-50/90'
                  }`}
                >
                  <span
                    className={`mt-0.5 w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0 ${
                      isCoastal
                        ? 'bg-[#0F766E]/10 text-[#0F766E]'
                        : 'bg-[#1B4332]/10 text-[#1B4332]'
                    }`}
                  >
                    {isCoastal ? (
                      <Waves className="w-4 h-4" />
                    ) : (
                      <Trees className="w-4 h-4" />
                    )}
                  </span>

                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] font-medium text-[#0F766E] truncate">
                      {pin.municipality} · {pin.isCompleted ? 'Completed' : 'Upcoming'}
                    </p>
                    <p className="text-sm font-semibold text-[#1B4332] leading-snug truncate">
                      {pin.title}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 truncate tabular-nums">
                      {pin.metricsLine}
                    </p>
                  </div>
                </button>
              );
            })
            )}
          </div>
        </aside>

        {/* Right Full Map Canvas */}
        <div className="lg:col-span-8 relative min-h-[430px] sm:min-h-[500px] lg:h-[580px] bg-slate-100">
          <div
            ref={mapContainerRef}
            className="w-full h-full min-h-[430px] sm:min-h-[500px] z-0"
            aria-label={`Interactive ${coverageLabel} coastal cleanup and tree planting map`}
          />

          {/* Top-right floating Basemap Switcher */}
          <div className="absolute top-3.5 right-3.5 z-[400] flex flex-col items-end gap-1.5">
            <div className="bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-2xl p-1 shadow-md inline-flex items-center gap-0.5">
              <span className="hidden sm:inline-flex items-center px-2 text-slate-400">
                <Layers className="w-3.5 h-3.5" />
              </span>
              {(['voyager', 'satellite', 'topo'] as BasemapStyle[]).map((styleKey) => (
                <button
                  key={styleKey}
                  type="button"
                  onClick={() => setBasemap(styleKey)}
                  className={`min-h-[34px] px-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    basemap === styleKey
                      ? 'bg-[#1B4332] text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {BASEMAP_CONFIG[styleKey].label}
                </button>
              ))}
            </div>
            {basemap === 'satellite' && (
              <button
                type="button"
                onClick={() => setShowLabels((prev) => !prev)}
                className={`min-h-[30px] px-2.5 rounded-xl border text-[11px] font-semibold shadow-sm cursor-pointer transition-colors ${
                  showLabels
                    ? 'bg-[#1B4332]/92 border-[#1B4332] text-white'
                    : 'bg-white/95 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {showLabels ? 'Labels: On' : 'Labels: Off'}
              </button>
            )}
          </div>

          {/* Bottom-right Legend when no card overlaps */}
          {!selectedPin && (
            <div className="absolute bottom-4 left-4 z-[400] bg-white/92 backdrop-blur-md border border-slate-200/90 rounded-xl px-3.5 py-2.5 shadow-sm flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-700">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0F766E]" />
                Coastal Cleanup
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-[#1B4332]" />
                Tree / Mangrove
              </span>
              <span className="hidden sm:inline text-slate-400">
                Select any pin to explore
              </span>
            </div>
          )}

          {/* Floating Location Detail Sheet */}
          {selectedPin && (
            <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:w-[410px] z-[400] bg-white/98 backdrop-blur-md rounded-2xl border border-slate-200/90 p-4 shadow-xl animate-modal-enter">
              <div className="flex gap-3.5 items-start">
                <div className="relative w-24 h-24 rounded-xl overflow-hidden shrink-0 bg-slate-100">
                  <ImageWithFallback
                    src={activePreviewImage}
                    alt={selectedPin.title}
                    fallbackLabel={selectedPin.municipality}
                    className="w-full h-full object-cover"
                  />
                  {selectedPin.beforeImageUrl && (
                    <div className="absolute bottom-1 left-1 right-1 flex gap-0.5 bg-slate-950/65 p-0.5 rounded-lg backdrop-blur-xs">
                      <button
                        type="button"
                        onClick={() => setPreviewStage('before')}
                        className={`flex-1 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                          previewStage === 'before'
                            ? 'bg-white text-slate-900'
                            : 'text-white/80'
                        }`}
                      >
                        Before
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewStage('after')}
                        className={`flex-1 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                          previewStage === 'after'
                            ? 'bg-[#D8F3DC] text-[#122E22]'
                            : 'text-white/80'
                        }`}
                      >
                        After
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0 pr-6">
                  <p className="text-[11px] font-medium text-[#0F766E] truncate flex items-center gap-1">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span>{selectedPin.municipality}</span>
                  </p>
                  <h3 className="font-display text-base sm:text-lg font-semibold text-[#1B4332] leading-snug line-clamp-2 mt-0.5">
                    {selectedPin.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">{selectedPin.statusLabel}</p>
                  <p className="text-xs font-semibold text-slate-800 mt-1.5 tabular-nums">
                    {selectedPin.metricsLine}
                  </p>
                </div>

                <button
                  type="button"
                  aria-label="Close site preview"
                  onClick={() => setSelectedPin(null)}
                  className="min-h-[34px] min-w-[34px] absolute top-2.5 right-2.5 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-3.5 pt-3 border-t border-slate-100 flex flex-wrap gap-2">
                <a
                  href={`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${selectedPin.latitude},${selectedPin.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[40px] flex-1 px-3 py-2 rounded-xl bg-[#0F766E] hover:bg-[#0D5E58] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Street View</span>
                </a>

                <a
                  href={getGoogleMapsDirectionsUrl(selectedPin.latitude, selectedPin.longitude)}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[40px] flex-1 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Navigation className="w-3.5 h-3.5 text-[#0F766E]" />
                  <span>Directions</span>
                </a>

                {selectedPin.rawEvent && !selectedPin.rawEvent.isCompleted && (
                  <button
                    type="button"
                    onClick={() => onRsvpEvent(selectedPin.rawEvent!)}
                    className="min-h-[40px] flex-1 px-3.5 py-2 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-xs font-semibold inline-flex items-center justify-center transition-colors cursor-pointer whitespace-nowrap"
                  >
                    RSVP Now
                  </button>
                )}

                {selectedPin.rawEvent && (
                  <button
                    type="button"
                    onClick={() => onOpenEventChat(selectedPin.rawEvent!.id)}
                    className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#0F766E]" />
                    <span>Chat</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
