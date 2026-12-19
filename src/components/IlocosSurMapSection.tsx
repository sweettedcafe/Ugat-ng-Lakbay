import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MessageCircle, Navigation, X } from 'lucide-react';
import { getGoogleMapsDirectionsUrl } from '../lib/supabase';
import { DriveCategory, DriveEvent, ImpactSite } from '../types/advocacy';
import { ImageWithFallback } from './ImageWithFallback';

type MapFilter = 'All' | DriveCategory;

interface MapPinItem {
  id: string;
  kind: 'event' | 'site';
  title: string;
  category: DriveCategory;
  municipality: string;
  statusLabel: string;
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
  onRsvpEvent: (event: DriveEvent) => void;
  onOpenEventChat: (eventId: string) => void;
}

function createPinIcon(category: DriveCategory, isCompleted: boolean, isSelected: boolean) {
  const color = category === 'Coastal Cleanup' ? '#0F766E' : '#1B4332';
  const ring = isSelected ? '0 0 0 5px rgba(216,243,220,0.95)' : '0 2px 8px rgba(0,0,0,0.28)';
  const size = isSelected ? 22 : 17;
  const borderStyle = isCompleted ? '2.5px solid #D8F3DC' : '2.5px solid #FFFFFF';

  return L.divIcon({
    className: 'ugat-map-pin',
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${color};border:${borderStyle};box-shadow:${ring};transition:transform 150ms ease;"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

export function IlocosSurMapSection({
  events,
  sites,
  onRsvpEvent,
  onOpenEventChat,
}: IlocosSurMapSectionProps) {
  const [filter, setFilter] = useState<MapFilter>('All');
  const [selectedPin, setSelectedPin] = useState<MapPinItem | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const pins = useMemo<MapPinItem[]>(() => {
    const eventPins: MapPinItem[] = events.map((evt) => ({
      id: `evt-${evt.id}`,
      kind: 'event',
      title: evt.title,
      category: evt.category,
      municipality: evt.municipality,
      statusLabel: evt.isCompleted ? 'Completed' : `Upcoming · ${evt.dateLabel}`,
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
      latitude: site.latitude,
      longitude: site.longitude,
      imageUrl: site.afterImageUrl,
      beforeImageUrl: site.beforeImageUrl,
      metricsLine: `${site.summaryMetric} · ${site.volunteersCount} volunteers`,
    }));

    const merged = [...eventPins, ...sitePins];
    return filter === 'All' ? merged : merged.filter((p) => p.category === filter);
  }, [events, sites, filter]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [17.56, 120.39],
      zoom: 10,
      scrollWheelZoom: false,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    map.on('click', () => {
      setSelectedPin(null);
    });

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Re-render pins when filter/selection/events change
  useEffect(() => {
    const layer = markersLayerRef.current;
    const map = mapInstanceRef.current;
    if (!layer || !map) return;

    layer.clearLayers();
    pins.forEach((pin) => {
      const isSelected = selectedPin?.id === pin.id;
      const isCompleted = pin.statusLabel.startsWith('Completed');
      const marker = L.marker([pin.latitude, pin.longitude], {
        icon: createPinIcon(pin.category, isCompleted, isSelected),
      });
      marker.on('click', () => {
        setSelectedPin(pin);
        map.panTo([pin.latitude, pin.longitude], { animate: true, duration: 0.35 });
      });
      marker.addTo(layer);
    });
  }, [pins, selectedPin?.id]);

  return (
    <section
      id="map"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 border-t border-slate-200/70"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8">
        <div className="max-w-2xl">
          <p className="text-xs sm:text-sm font-medium text-[#0F766E] mb-1.5">
            Interactive Coverage
          </p>
          <h2
            className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-[#1B4332]"
            style={{ textWrap: 'balance' }}
          >
            Ilocos Sur impact map
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
            Tap any pin across Ilocos Sur to view drive details, before-and-after documentation, and Google Maps directions.
          </p>
        </div>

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
                    ? 'bg-[#1B4332] text-white'
                    : 'text-slate-600 hover:text-[#1B4332]'
                }`}
              >
                {opt === 'All' ? 'All Pins' : opt}
              </button>
            )
          )}
        </div>
      </div>

      <div className="relative rounded-2xl overflow-hidden border border-slate-200/90 bg-slate-100 shadow-xs">
        <div
          ref={mapContainerRef}
          className="w-full h-[420px] sm:h-[480px] z-0"
          aria-label="Interactive map of coastal cleanup and tree planting sites in Ilocos Sur"
        />

        {/* Compact legend */}
        <div className="absolute top-3 right-3 z-[400] bg-white/95 backdrop-blur-sm border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 flex flex-col gap-1.5 shadow-xs">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#0F766E] border border-white shrink-0" />
            <span>Coastal Cleanup</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#1B4332] border border-white shrink-0" />
            <span>Tree / Mangrove</span>
          </div>
        </div>

        {/* Selected pin preview sheet */}
        {selectedPin && (
          <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:w-[400px] z-[400] bg-white rounded-2xl border border-slate-200 p-4 shadow-lg animate-modal-enter">
            <div className="flex gap-3.5 items-start">
              <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 bg-slate-100">
                <ImageWithFallback
                  src={selectedPin.imageUrl}
                  alt={selectedPin.title}
                  fallbackLabel={selectedPin.municipality}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="flex-1 min-w-0 pr-6">
                <p className="text-[11px] font-medium text-[#0F766E] truncate">
                  {selectedPin.municipality}
                </p>
                <h3 className="font-display text-base font-semibold text-[#1B4332] leading-snug line-clamp-2">
                  {selectedPin.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{selectedPin.statusLabel}</p>
                <p className="text-xs font-medium text-slate-700 mt-1 tabular-nums">
                  {selectedPin.metricsLine}
                </p>
              </div>

              <button
                type="button"
                aria-label="Close site preview"
                onClick={() => setSelectedPin(null)}
                className="min-h-[36px] min-w-[36px] absolute top-2 right-2 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3.5 pt-3 border-t border-slate-100 flex flex-wrap gap-2">
              <a
                href={getGoogleMapsDirectionsUrl(selectedPin.latitude, selectedPin.longitude)}
                target="_blank"
                rel="noreferrer"
                className="min-h-[40px] flex-1 px-3.5 py-2 rounded-xl bg-[#0F766E] hover:bg-[#0D5E58] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Get Directions</span>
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
                  aria-label={`Open community chat for ${selectedPin.title}`}
                  onClick={() => onOpenEventChat(selectedPin.rawEvent!.id)}
                  className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Chat</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
