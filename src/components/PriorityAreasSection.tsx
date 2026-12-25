import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Calendar,
  Compass,
  ExternalLink,
  Eye,
  Layers,
  MapPin,
  Maximize2,
  Mountain,
  Navigation,
  PlusCircle,
  Satellite,
  Tag,
  Trees,
  Waves,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  ILOCOS_SUR_PRIORITY_AREAS,
  PRIORITY_ACTION_FILTERS,
  PriorityActionType,
  PriorityArea,
} from '../data/priorityAreas';
import {
  getCoverageMapView,
  isCoverageRestricted,
  isMunicipalityActive,
} from '../lib/coverage';
import { isValidLatLng, safeFlyTo, safeFlyToBounds } from '../lib/leafletSafe';
import { getGoogleMapsDirectionsUrl } from '../lib/supabase';

type SatelliteMode = 'esri' | 'closeup' | 'nasa' | 'topo';

interface PriorityAreasSectionProps {
  activeMunicipalities?: string[];
  coverageLabel?: string;
  onCreateDriveFromArea: (area: PriorityArea) => void;
  onCreateDriveInMunicipality?: (municipality: string) => void;
}

function getPastIsoDate(daysAgo: number): { value: string; label: string } {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - daysAgo);
  const value = date.toISOString().slice(0, 10);
  const shortLabel = new Intl.DateTimeFormat('en-PH', {
    month: 'short',
    day: 'numeric',
  }).format(date);
  return {
    value,
    label: daysAgo === 1 ? `Yesterday (${shortLabel})` : `${daysAgo}d ago (${shortLabel})`,
  };
}

function getActionIcon(actionType: PriorityActionType) {
  switch (actionType) {
    case 'coastal_cleanup':
      return Waves;
    case 'mangrove_planting':
    case 'tree_planting':
      return Trees;
    case 'river_erosion':
    default:
      return Mountain;
  }
}

function createPriorityPinIcon(actionType: PriorityActionType, isSelected: boolean) {
  const isCoastalOrRiver = actionType === 'coastal_cleanup' || actionType === 'river_erosion';
  const fill = isCoastalOrRiver ? '#0F766E' : '#1B4332';
  const ring = isSelected ? '#D8F3DC' : '#FFFFFF';
  const scale = isSelected ? 1.25 : 1;

  const glyph =
    actionType === 'coastal_cleanup'
      ? `<path d="M5.5 11.5c1.1-1.3 2.4-1.3 3.5 0s2.4 1.3 3.5 0 2.4-1.3 3.5 0M5.5 15c1.1-1.3 2.4-1.3 3.5 0s2.4 1.3 3.5 0 2.4-1.3 3.5 0" fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round"/>`
      : actionType === 'river_erosion'
        ? `<path d="M4 16l4.5-6.5 3.5 4.5 2.5-3 5.5 5H4z" fill="none" stroke="white" stroke-width="1.7" stroke-linejoin="round"/>`
        : `<path d="M12 6l-4.2 5.4h2.4L8.2 15.8h7.6l-2-4.4h2.4L12 6zm0 9.8v2.4" fill="none" stroke="white" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`;

  const html = `
    <div style="width:36px;height:44px;transform:scale(${scale});transform-origin:bottom center;transition:transform 180ms cubic-bezier(0.16,1,0.3,1);filter:drop-shadow(0 5px 12px rgba(15,23,42,0.34));">
      <svg viewBox="0 0 36 44" width="36" height="44" xmlns="http://www.w3.org/2000/svg">
        <path d="M18 2C9.2 2 2 8.7 2 17c0 10.2 14.3 23.8 15 24.4a1.4 1.4 0 0 0 2 0C19.7 40.8 34 27.2 34 17 34 8.7 26.8 2 18 2Z" fill="${fill}" stroke="${ring}" stroke-width="${isSelected ? '3' : '2.2'}"/>
        <g transform="translate(6, 4.5)">${glyph}</g>
      </svg>
    </div>
  `;

  return L.divIcon({
    className: 'ugat-priority-pin',
    html,
    iconSize: [36, 44],
    iconAnchor: [18, 42],
    tooltipAnchor: [0, -38],
  });
}

function getNasaWorldviewUrl(lat: number, lng: number, dateIso: string): string {
  const pad = 0.25;
  const bbox = `${(lng - pad).toFixed(4)},${(lat - pad).toFixed(4)},${(lng + pad).toFixed(4)},${(lat + pad).toFixed(4)}`;
  return `https://worldview.earthdata.nasa.gov/?v=${bbox}&t=${dateIso}&l=VIIRS_SNPP_CorrectedReflectance_TrueColor,Reference_Labels_15m,Coastlines_15m`;
}

function getStreetViewUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lng}`;
}

function getGoogleSatellite3dUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/@${lat},${lng},260m/data=!3m1!1e3`;
}

function getGoogleSatelliteEmbedUrl(lat: number, lng: number, zoom: number): string {
  return `https://maps.google.com/maps?q=${lat},${lng}&t=k&z=${zoom}&ie=UTF8&iwloc=&output=embed`;
}

export function PriorityAreasSection({
  activeMunicipalities = [],
  coverageLabel = 'Ilocos Sur',
  onCreateDriveFromArea,
  onCreateDriveInMunicipality,
}: PriorityAreasSectionProps) {
  const nasaDates = useMemo(
    () => [getPastIsoDate(1), getPastIsoDate(2), getPastIsoDate(3), getPastIsoDate(5), getPastIsoDate(7)],
    []
  );

  const restricted = isCoverageRestricted(activeMunicipalities);

  const coverageAreas = useMemo(() => {
    if (!restricted) return ILOCOS_SUR_PRIORITY_AREAS;
    return ILOCOS_SUR_PRIORITY_AREAS.filter((area) =>
      isMunicipalityActive(area.municipality, activeMunicipalities)
    );
  }, [activeMunicipalities, restricted]);

  const [actionFilter, setActionFilter] = useState<'all' | PriorityActionType>('all');
  const [selectedId, setSelectedId] = useState<string>(
    coverageAreas[0]?.id ?? ILOCOS_SUR_PRIORITY_AREAS[0].id
  );
  const [satelliteMode, setSatelliteMode] = useState<SatelliteMode>('esri');
  const [showLabels, setShowLabels] = useState(true);
  const [nasaDate, setNasaDate] = useState<string>(nasaDates[1].value);
  const [closeupZoom, setCloseupZoom] = useState<number>(18);
  const [expandedOpen, setExpandedOpen] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const baseLayerRef = useRef<L.TileLayer | null>(null);
  const labelsLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const hasMountedFocusRef = useRef(false);

  const expandedMapRef = useRef<HTMLDivElement | null>(null);
  const expandedInstanceRef = useRef<L.Map | null>(null);

  const filteredAreas = useMemo(() => {
    if (actionFilter === 'all') return coverageAreas;
    return coverageAreas.filter((area) => area.actionType === actionFilter);
  }, [coverageAreas, actionFilter]);

  const selectedArea = useMemo(() => {
    return filteredAreas.find((a) => a.id === selectedId) ?? filteredAreas[0] ?? null;
  }, [filteredAreas, selectedId]);

  const fallbackView = useMemo(
    () => getCoverageMapView(activeMunicipalities),
    [activeMunicipalities]
  );

  const activeCoords =
    selectedArea && isValidLatLng(selectedArea.latitude, selectedArea.longitude)
      ? { lat: selectedArea.latitude, lng: selectedArea.longitude, zoom: selectedArea.satelliteZoom }
      : { lat: fallbackView.center[0], lng: fallbackView.center[1], zoom: fallbackView.zoom };

  useEffect(() => {
    if (filteredAreas.length > 0 && !filteredAreas.some((a) => a.id === selectedId)) {
      setSelectedId(filteredAreas[0].id);
    }
  }, [filteredAreas, selectedId]);

  // Reset action filter when admin switches coverage and the active action filter yields 0 results
  const coverageKey = activeMunicipalities.join('|');
  useEffect(() => {
    setActionFilter('all');
  }, [coverageKey]);

  // Initialize Leaflet satellite map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [activeCoords.lat, activeCoords.lng],
      zoom: activeCoords.zoom,
      maxZoom: 21,
      scrollWheelZoom: false,
      zoomControl: false,
    });

    L.control.zoom({ position: 'topleft' }).addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    setTimeout(() => map.invalidateSize(), 160);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      baseLayerRef.current = null;
      labelsLayerRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Update free satellite basemap layer
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (baseLayerRef.current) {
      map.removeLayer(baseLayerRef.current);
      baseLayerRef.current = null;
    }

    if (satelliteMode === 'esri' || satelliteMode === 'closeup') {
      baseLayerRef.current = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics',
          maxNativeZoom: 18,
          maxZoom: 21,
        }
      ).addTo(map);
      baseLayerRef.current.bringToBack();
    } else if (satelliteMode === 'nasa') {
      baseLayerRef.current = L.tileLayer(
        `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_SNPP_CorrectedReflectance_TrueColor/default/${nasaDate}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`,
        {
          attribution: 'Daily pass &copy; NASA EOSDIS GIBS (VIIRS)',
          maxNativeZoom: 9,
          maxZoom: 12,
        }
      ).addTo(map);
      baseLayerRef.current.bringToBack();
    } else {
      baseLayerRef.current = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Tiles &copy; Esri',
          maxNativeZoom: 18,
          maxZoom: 21,
        }
      ).addTo(map);
      baseLayerRef.current.bringToBack();
    }
  }, [satelliteMode, nasaDate]);

  // Free Esri place labels overlay toggle
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (labelsLayerRef.current) {
      map.removeLayer(labelsLayerRef.current);
      labelsLayerRef.current = null;
    }

    if (showLabels && satelliteMode === 'esri') {
      labelsLayerRef.current = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        {
          maxNativeZoom: 18,
          maxZoom: 21,
          opacity: 0.92,
        }
      ).addTo(map);
    }
  }, [showLabels, satelliteMode]);

  // Render clickable markers
  useEffect(() => {
    const layer = markersLayerRef.current;
    const map = mapInstanceRef.current;
    if (!layer || !map) return;

    layer.clearLayers();
    filteredAreas.forEach((area) => {
      const isSelected = selectedArea?.id === area.id;
      const marker = L.marker([area.latitude, area.longitude], {
        icon: createPriorityPinIcon(area.actionType, isSelected),
        zIndexOffset: isSelected ? 600 : 0,
      });

      marker.bindTooltip(`${area.name} · ${area.municipality}`, {
        direction: 'top',
        className: 'ugat-pin-tooltip',
        offset: [0, -4],
      });

      marker.on('click', () => {
        setSelectedId(area.id);
      });

      marker.addTo(layer);
    });
  }, [filteredAreas, selectedArea?.id]);

  // Fly smoothly to selected area or fallback coverage center whenever selection or satellite mode changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || satelliteMode === 'closeup') return;

    // Initial view is already set in L.map(...); avoid calling flyTo while layout is settling
    if (!hasMountedFocusRef.current) {
      hasMountedFocusRef.current = true;
      return;
    }

    const targetZoom = satelliteMode === 'nasa' ? 9 : activeCoords.zoom;
    safeFlyTo(map, activeCoords.lat, activeCoords.lng, targetZoom, {
      duration: 0.75,
    });
  }, [activeCoords.lat, activeCoords.lng, activeCoords.zoom, satelliteMode]);

  // Expanded high-zoom interactive aerial modal map
  useEffect(() => {
    if (!expandedOpen || !expandedMapRef.current || satelliteMode === 'closeup') return;

    const map = L.map(expandedMapRef.current, {
      center: [activeCoords.lat, activeCoords.lng],
      zoom: satelliteMode === 'nasa' ? 9 : 18,
      maxZoom: 21,
      scrollWheelZoom: true,
      zoomControl: true,
    });

    if (satelliteMode === 'nasa') {
      L.tileLayer(
        `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_SNPP_CorrectedReflectance_TrueColor/default/${nasaDate}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`,
        {
          attribution: 'Daily pass &copy; NASA EOSDIS GIBS (VIIRS)',
          maxNativeZoom: 9,
          maxZoom: 12,
        }
      ).addTo(map);
    } else if (satelliteMode === 'topo') {
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
        { attribution: 'Tiles &copy; Esri', maxNativeZoom: 18, maxZoom: 21 }
      ).addTo(map);
    } else {
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics',
          maxNativeZoom: 18,
          maxZoom: 21,
        }
      ).addTo(map);
      if (showLabels) {
        L.tileLayer(
          'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
          { maxNativeZoom: 18, maxZoom: 21, opacity: 0.9 }
        ).addTo(map);
      }
    }

    if (selectedArea) {
      L.marker([selectedArea.latitude, selectedArea.longitude], {
        icon: createPriorityPinIcon(selectedArea.actionType, true),
      })
        .bindTooltip(`${selectedArea.name} · ${selectedArea.municipality}`, {
          direction: 'top',
          className: 'ugat-pin-tooltip',
          offset: [0, -4],
        })
        .addTo(map);
    }

    expandedInstanceRef.current = map;
    setTimeout(() => map.invalidateSize(), 150);

    return () => {
      map.remove();
      expandedInstanceRef.current = null;
    };
  }, [expandedOpen, selectedArea, activeCoords.lat, activeCoords.lng, satelliteMode, nasaDate, showLabels]);

  useEffect(() => {
    if (!expandedOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpandedOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expandedOpen]);

  const handleZoomCloser = () => {
    if (satelliteMode === 'closeup') {
      setCloseupZoom((z) => Math.min(20, z + 1));
      return;
    }
    if (satelliteMode === 'nasa') {
      setSatelliteMode('esri');
      setTimeout(() => {
        safeFlyTo(mapInstanceRef.current, activeCoords.lat, activeCoords.lng, 18, {
          duration: 0.7,
        });
      }, 120);
      return;
    }
    const map = mapInstanceRef.current;
    if (!map) return;
    const nextZoom = Math.min(21, Math.max(map.getZoom() + 2, 18));
    safeFlyTo(map, activeCoords.lat, activeCoords.lng, nextZoom, { duration: 0.6 });
  };

  const ActiveIcon = getActionIcon(selectedArea?.actionType ?? 'coastal_cleanup');
  const displayName = selectedArea?.name ?? coverageLabel;
  const displayMunicipality = selectedArea?.municipality ?? coverageLabel;
  const displayBarangay = selectedArea?.barangay ?? '';
  const displayActionLabel = selectedArea?.actionLabel ?? 'Area Preview';

  return (
    <section
      id="suggested-areas"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 border-t border-slate-200/70"
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-7">
        <div className="max-w-2xl">
          <p className="text-xs sm:text-sm font-medium text-[#0F766E] mb-1.5">
            Where Help Is Needed Next
          </p>
          <h2
            className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-[#1B4332]"
            style={{ textWrap: 'balance' }}
          >
            Suggested priority areas with free satellite view
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
            Explore real coastal stretches, mangrove estuaries, river mouths, and watershed slopes across {coverageLabel}. Inspect each barangay from space using free Esri high-res imagery or recent daily NASA satellite passes, then launch a drive in one click.
          </p>
        </div>

        {/* Action filter tabs */}
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 self-start">
          {PRIORITY_ACTION_FILTERS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setActionFilter(opt.id)}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                actionFilter === opt.id
                  ? 'bg-[#1B4332] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#1B4332]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-slate-200/90 bg-white shadow-sm">
        {/* Left Rail: Priority Sites */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200/80 flex flex-col max-h-[320px] lg:max-h-[620px]">
          <div className="px-5 py-4 border-b border-slate-100 bg-[#F8FAFC] flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[#1B4332] flex items-center gap-1.5">
                <Compass className="w-4 h-4 text-[#0F766E]" />
                <span>{filteredAreas.length} suggested sites</span>
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {restricted ? `${coverageLabel} · Barangays` : 'North · Central · South Ilocos Sur'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const map = mapInstanceRef.current;
                if (!map) return;
                if (filteredAreas.length > 0) {
                  safeFlyToBounds(
                    map,
                    filteredAreas.map((a) => [a.latitude, a.longitude] as [number, number]),
                    {
                      padding: [48, 48],
                      maxZoom: restricted ? 14 : 10,
                      duration: 0.7,
                    }
                  );
                } else {
                  safeFlyTo(map, activeCoords.lat, activeCoords.lng, activeCoords.zoom, {
                    duration: 0.7,
                  });
                }
              }}
              className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-[#ECFDF3] text-[11px] font-semibold text-[#1B4332] whitespace-nowrap cursor-pointer"
            >
              {restricted ? 'View Area' : 'View Province'}
            </button>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {filteredAreas.length === 0 ? (
              <div className="px-5 py-10 text-center space-y-2">
                <MapPin className="w-6 h-6 text-slate-300 mx-auto" />
                <p className="text-sm font-medium text-slate-700">
                  {coverageAreas.length === 0
                    ? `No pre-mapped barangays in ${coverageLabel} yet`
                    : 'No barangays match this activity filter'}
                </p>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {coverageAreas.length === 0
                    ? `You can still inspect ${coverageLabel} on the satellite map and launch a drive anywhere inside the area.`
                    : 'Switch back to All Areas to view all suggested barangays.'}
                </p>
              </div>
            ) : (
              filteredAreas.map((area) => {
                const Icon = getActionIcon(area.actionType);
                const isSelected = selectedArea?.id === area.id;
                return (
                  <button
                    key={area.id}
                    type="button"
                    onClick={() => setSelectedId(area.id)}
                    className={`w-full text-left px-5 py-3.5 flex items-start gap-3 transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#ECFDF3]' : 'hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0 ${
                        area.actionType === 'coastal_cleanup' || area.actionType === 'river_erosion'
                          ? 'bg-[#0F766E]/12 text-[#0F766E]'
                          : 'bg-[#1B4332]/12 text-[#1B4332]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-medium text-[#0F766E] truncate">
                        {area.zone} · {area.municipality} · {area.priority} priority
                      </p>
                      <p className="text-sm font-semibold text-[#1B4332] truncate leading-snug">
                        {area.name}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        {area.actionLabel} · {area.barangay}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Panel: Free Satellite Viewer + Site Brief */}
        <div className="lg:col-span-8 flex flex-col">
          {/* Satellite Map Viewport */}
          <div className="relative h-[360px] sm:h-[420px] bg-slate-900">
            <div
              ref={mapContainerRef}
              className={`w-full h-full z-0 ${satelliteMode === 'closeup' ? 'invisible pointer-events-none' : ''}`}
              aria-label={`Free satellite view of ${displayName}, ${displayMunicipality}`}
            />

            {satelliteMode === 'closeup' && (
              <iframe
                key={`${selectedArea?.id ?? coverageKey}-${closeupZoom}`}
                title={`Close-up satellite view of ${displayName}, ${displayMunicipality}`}
                src={getGoogleSatelliteEmbedUrl(
                  activeCoords.lat,
                  activeCoords.lng,
                  closeupZoom
                )}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="absolute inset-0 w-full h-full border-0 z-10 bg-slate-900"
              />
            )}

            {/* Top-right Satellite Mode Switcher */}
            <div className="absolute top-3.5 right-3.5 z-[400] flex flex-col items-end gap-2">
              <div className="bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-2xl p-1 shadow-md inline-flex flex-wrap justify-end items-center gap-0.5 max-w-[92vw]">
                <button
                  type="button"
                  onClick={() => setSatelliteMode('esri')}
                  className={`min-h-[34px] px-2.5 sm:px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                    satelliteMode === 'esri'
                      ? 'bg-[#1B4332] text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Satellite className="w-3.5 h-3.5" />
                  <span>High-Res</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCloseupZoom(18);
                    setSatelliteMode('closeup');
                  }}
                  className={`min-h-[34px] px-2.5 sm:px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                    satelliteMode === 'closeup'
                      ? 'bg-[#0F766E] text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                  <span>Close-Up</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSatelliteMode('nasa')}
                  className={`min-h-[34px] px-2.5 sm:px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                    satelliteMode === 'nasa'
                      ? 'bg-[#0F766E] text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>NASA Daily</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSatelliteMode('topo')}
                  className={`min-h-[34px] px-2.5 sm:px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                    satelliteMode === 'topo'
                      ? 'bg-[#1B4332] text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Terrain</span>
                </button>
              </div>

              <div className="flex flex-wrap justify-end items-center gap-1.5">
                {satelliteMode === 'nasa' && (
                  <select
                    aria-label="Select NASA daily satellite pass date"
                    value={nasaDate}
                    onChange={(e) => setNasaDate(e.target.value)}
                    className="min-h-[32px] px-2.5 rounded-xl bg-white/95 border border-slate-200 text-[11px] font-semibold text-slate-800 shadow-sm cursor-pointer"
                  >
                    {nasaDates.map((d) => (
                      <option key={d.value} value={d.value}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                )}

                <button
                  type="button"
                  onClick={handleZoomCloser}
                  className="min-h-[32px] px-2.5 rounded-xl bg-white/95 hover:bg-[#ECFDF3] border border-slate-200 text-[#1B4332] text-[11px] font-semibold inline-flex items-center gap-1 shadow-sm cursor-pointer"
                >
                  <ZoomIn className="w-3 h-3 text-[#0F766E]" />
                  <span>Zoom Closer</span>
                </button>

                {satelliteMode === 'esri' && (
                  <button
                    type="button"
                    onClick={() => setShowLabels((prev) => !prev)}
                    className={`min-h-[32px] px-2.5 rounded-xl border text-[11px] font-semibold inline-flex items-center gap-1 shadow-sm cursor-pointer transition-colors ${
                      showLabels
                        ? 'bg-[#1B4332]/92 border-[#1B4332] text-white'
                        : 'bg-white/95 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Tag className="w-3 h-3" />
                    <span>Labels</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setExpandedOpen(true)}
                  aria-label="Expand satellite view"
                  className="min-h-[32px] px-2.5 rounded-xl bg-white/95 hover:bg-slate-100 border border-slate-200 text-slate-800 text-[11px] font-semibold inline-flex items-center gap-1 shadow-sm cursor-pointer"
                >
                  <Maximize2 className="w-3 h-3 text-[#0F766E]" />
                  <span className="hidden sm:inline">Expand</span>
                </button>
              </div>
            </div>

            {/* Bottom-left source clarity bar */}
            <div className="absolute bottom-3 left-3 z-[400] max-w-[92%] rounded-xl bg-slate-950/75 backdrop-blur-xs text-white px-3 py-1.5 text-[11px] leading-snug">
              {satelliteMode === 'nasa' ? (
                <span>
                  NASA VIIRS daily pass ({nasaDate}) · Regional view (~250m resolution, clouds may appear)
                </span>
              ) : satelliteMode === 'closeup' ? (
                <span>
                  Google Maps close-up satellite (z{closeupZoom}) · If blocked in preview, use 3D View or Street View below
                </span>
              ) : satelliteMode === 'esri' ? (
                <span>
                  Free Esri World Imagery (zoom up to 21) · {activeCoords.lat.toFixed(4)}°N, {activeCoords.lng.toFixed(4)}°E
                </span>
              ) : (
                <span>
                  Free Esri Topographic Map · Useful for reading river basins &amp; upland slopes
                </span>
              )}
            </div>
          </div>

          {/* Selected Priority Area Detail Panel */}
          {selectedArea ? (
            <div className="p-5 sm:p-6 bg-white flex-1 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#0F766E] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="inline-flex items-center gap-1">
                        <ActiveIcon className="w-3.5 h-3.5" />
                        {selectedArea.actionLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{selectedArea.priority} Priority</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {selectedArea.barangay}, {selectedArea.municipality}
                      </span>
                    </p>
                    <h3 className="mt-1 font-display text-xl sm:text-2xl font-semibold text-[#1B4332]">
                      {selectedArea.name}
                    </h3>
                  </div>

                  <span className="text-xs font-mono text-slate-500 tabular-nums shrink-0 inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#0F766E]" />
                    {selectedArea.latitude.toFixed(4)}, {selectedArea.longitude.toFixed(4)}
                  </span>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">{selectedArea.reason}</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                  <div>
                    <p className="text-xs font-semibold text-[#1B4332] mb-1.5">
                      Recommended drive actions
                    </p>
                    <ul className="space-y-1 text-xs sm:text-sm text-slate-600">
                      {selectedArea.suggestedActivities.map((item) => (
                        <li key={item} className="leading-snug">
                          · {item}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2 text-xs sm:text-sm">
                    <p className="text-slate-600">
                      <strong className="font-semibold text-[#1B4332]">Species / Gear:</strong>{' '}
                      {selectedArea.speciesOrGear}
                    </p>
                    <p className="text-slate-600">
                      <strong className="font-semibold text-[#1B4332]">Best Window:</strong>{' '}
                      {selectedArea.bestWindow}
                    </p>
                    <p className="text-slate-600">
                      <strong className="font-semibold text-[#1B4332]">Local Coordination:</strong>{' '}
                      {selectedArea.partnerTip}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onCreateDriveFromArea(selectedArea)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Create Drive Here</span>
                </button>

                <a
                  href={getStreetViewUrl(selectedArea.latitude, selectedArea.longitude)}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#0D5E58] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  <Eye className="w-4 h-4" />
                  <span>Street View (360°)</span>
                </a>

                <a
                  href={getGoogleSatellite3dUrl(selectedArea.latitude, selectedArea.longitude)}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[#1B4332]/25 bg-[#ECFDF3] hover:bg-[#D8F3DC] text-[#1B4332] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  <Satellite className="w-4 h-4 text-[#0F766E]" />
                  <span>3D Aerial View</span>
                </a>

                <a
                  href={getGoogleMapsDirectionsUrl(selectedArea.latitude, selectedArea.longitude)}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  <Navigation className="w-4 h-4 text-[#0F766E]" />
                  <span>Directions</span>
                </a>

                <a
                  href={getNasaWorldviewUrl(
                    selectedArea.latitude,
                    selectedArea.longitude,
                    nasaDate
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  <ExternalLink className="w-4 h-4 text-[#0F766E]" />
                  <span>NASA Worldview</span>
                </a>
              </div>

              <p className="text-[11px] text-slate-400 leading-relaxed">
                {selectedArea.sourceNote} Free satellite views require no API key. Street View (360°) opens the closest available ground-level photo along nearby coastal roads; remote beaches or tidal flats may show aerial imagery instead.
              </p>
            </div>
          ) : (
            <div className="p-5 sm:p-6 bg-white flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#1B4332]">
                  {coverageLabel} satellite preview
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  No barangays in {coverageLabel} are pre-loaded in our priority list yet. Zoom around the satellite map above to inspect local rivers, shores, or hills, then launch the first drive for your community.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {onCreateDriveInMunicipality && (
                  <button
                    type="button"
                    onClick={() =>
                      onCreateDriveInMunicipality(
                        activeMunicipalities[0] ?? 'Santa Maria'
                      )
                    }
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>Create Drive in {coverageLabel}</span>
                  </button>
                )}
                <a
                  href={getStreetViewUrl(activeCoords.lat, activeCoords.lng)}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#0D5E58] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
                >
                  <Eye className="w-4 h-4" />
                  <span>Street View (360°)</span>
                </a>
                <a
                  href={getGoogleSatellite3dUrl(activeCoords.lat, activeCoords.lng)}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[#1B4332]/25 bg-[#ECFDF3] hover:bg-[#D8F3DC] text-[#1B4332] text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
                >
                  <Satellite className="w-4 h-4 text-[#0F766E]" />
                  <span>3D Aerial View</span>
                </a>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Expanded Full-Screen Aerial & Ground-View Inspector */}
      {expandedOpen && (
        <div
          className="fixed inset-0 z-[75] bg-slate-950/88 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-modal-enter"
          role="dialog"
          aria-modal="true"
          aria-label={`Expanded satellite view of ${displayName}`}
          onClick={() => setExpandedOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-6xl h-[88vh] rounded-3xl bg-white overflow-hidden shadow-2xl border border-slate-200 flex flex-col"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-[#F8FAFC] shrink-0">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#0F766E] truncate">
                  {displayBarangay ? `${displayBarangay}, ` : ''}
                  {displayMunicipality} · {displayActionLabel}
                </p>
                <h3 className="font-display text-lg sm:text-xl font-semibold text-[#1B4332] truncate">
                  {displayName}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={getStreetViewUrl(activeCoords.lat, activeCoords.lng)}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[38px] px-3 rounded-xl bg-[#0F766E] hover:bg-[#0D5E58] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Street View (360°)</span>
                </a>
                <a
                  href={getGoogleSatellite3dUrl(activeCoords.lat, activeCoords.lng)}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[38px] px-3 rounded-xl bg-[#ECFDF3] border border-[#D8F3DC] hover:bg-[#D8F3DC] text-[#1B4332] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Satellite className="w-3.5 h-3.5 text-[#0F766E]" />
                  <span>3D Aerial</span>
                </a>
                <button
                  type="button"
                  onClick={() => setExpandedOpen(false)}
                  aria-label="Close expanded satellite view"
                  className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 inline-flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="relative flex-1 bg-slate-900">
              {satelliteMode === 'closeup' ? (
                <iframe
                  title={`Full close-up satellite view of ${displayName}`}
                  src={getGoogleSatelliteEmbedUrl(
                    activeCoords.lat,
                    activeCoords.lng,
                    Math.min(20, closeupZoom + 1)
                  )}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="w-full h-full border-0 bg-slate-900"
                />
              ) : (
                <div ref={expandedMapRef} className="w-full h-full z-0" />
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
