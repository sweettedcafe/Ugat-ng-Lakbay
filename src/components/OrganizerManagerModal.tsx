import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Camera, MapPin, PlusCircle, X } from 'lucide-react';
import { ILOCOS_SUR_MUNICIPALITIES } from '../data/seedData';
import { CreateEventInput } from '../hooks/useAdvocacyStore';
import { DriveCategory, DriveEvent } from '../types/advocacy';

interface OrganizerManagerModalProps {
  isOpen: boolean;
  events: DriveEvent[];
  onClose: () => void;
  onCreateEvent: (input: CreateEventInput) => DriveEvent | null;
  onCompleteEvent: (
    eventId: string,
    payload: {
      trashKg: number;
      seedlings: number;
      beforeImageUrl?: string;
      afterImageUrl?: string;
    }
  ) => boolean;
  onNotify: (msg: string) => void;
}

export function OrganizerManagerModal({
  isOpen,
  events,
  onClose,
  onCreateEvent,
  onCompleteEvent,
  onNotify,
}: OrganizerManagerModalProps) {
  const [tab, setTab] = useState<'create' | 'complete'>('create');

  // Create Drive form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DriveCategory>('Coastal Cleanup');
  const [isoDate, setIsoDate] = useState('2027-03-14');
  const [timeLabel, setTimeLabel] = useState('6:00 AM – 9:30 AM');
  const [municipality, setMunicipality] = useState('Vigan City');
  const [location, setLocation] = useState('');
  const [assemblyPoint, setAssemblyPoint] = useState('');
  const [totalSpots, setTotalSpots] = useState('50');
  const [description, setDescription] = useState('');
  const [pinCoords, setPinCoords] = useState<{ lat: number; lng: number }>({
    lat: 17.5747,
    lng: 120.3869,
  });

  // Complete Drive / Photo upload state
  const [selectedEventId, setSelectedEventId] = useState(events[0]?.id ?? '');
  const [trashKg, setTrashKg] = useState('120');
  const [seedlings, setSeedlings] = useState('0');
  const [beforePreview, setBeforePreview] = useState<string | undefined>(undefined);
  const [afterPreview, setAfterPreview] = useState<string | undefined>(undefined);

  const pickerMapRef = useRef<HTMLDivElement | null>(null);
  const mapObjRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    if (!isOpen || tab !== 'create' || !pickerMapRef.current) return;

    const map = L.map(pickerMapRef.current, {
      center: [pinCoords.lat, pinCoords.lng],
      zoom: 11,
      scrollWheelZoom: false,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);

    const marker = L.circleMarker([pinCoords.lat, pinCoords.lng], {
      radius: 9,
      color: '#FFFFFF',
      weight: 2.5,
      fillColor: '#1B4332',
      fillOpacity: 1,
    }).addTo(map) as unknown as L.Marker;

    map.on('click', (e: L.LeafletMouseEvent) => {
      const next = { lat: Number(e.latlng.lat.toFixed(5)), lng: Number(e.latlng.lng.toFixed(5)) };
      setPinCoords(next);
      (marker as unknown as L.CircleMarker).setLatLng([next.lat, next.lng]);
    });

    mapObjRef.current = map;
    markerRef.current = marker;

    setTimeout(() => map.invalidateSize(), 150);

    return () => {
      map.remove();
      mapObjRef.current = null;
      markerRef.current = null;
    };
  }, [isOpen, tab]);

  if (!isOpen) return null;

  const readImageFile = (
    e: ChangeEvent<HTMLInputElement>,
    setter: (dataUrl: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) {
      onNotify('Please select a valid image file.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      onNotify('Image must be under 4 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setter(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleCreateSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !location.trim()) {
      onNotify('Please enter both a drive title and location.');
      return;
    }
    const dateObj = new Date(`${isoDate}T06:00:00`);
    const dateLabel = Number.isNaN(dateObj.getTime())
      ? isoDate
      : new Intl.DateTimeFormat('en-PH', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }).format(dateObj);

    const created = onCreateEvent({
      title,
      category,
      dateLabel,
      isoDate,
      timeLabel,
      location,
      municipality,
      latitude: pinCoords.lat,
      longitude: pinCoords.lng,
      totalSpots: Number(totalSpots) || 50,
      description:
        description.trim() ||
        'Community-led drive protecting Ilocos Sur coastlines and green buffers.',
      assemblyPoint,
      bringItems: 'Reusable water bottle, sun protection, and sturdy footwear',
    });

    if (created) {
      onNotify(`Created "${created.title}" + auto-created its community chat!`);
      setTitle('');
      setLocation('');
      setAssemblyPoint('');
      setDescription('');
      onClose();
    }
  };

  const handleCompleteSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedEventId) return;
    const ok = onCompleteEvent(selectedEventId, {
      trashKg: Number(trashKg) || 0,
      seedlings: Number(seedlings) || 0,
      beforeImageUrl: beforePreview,
      afterImageUrl: afterPreview,
    });
    if (ok) {
      onNotify('Before/after photos & final impact logged!');
      setBeforePreview(undefined);
      setAfterPreview(undefined);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="org-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl bg-white rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 max-h-[92vh] overflow-y-auto animate-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between px-6 pt-6 pb-4 border-b border-slate-100">
          <div>
            <h3 id="org-modal-title" className="font-display text-xl sm:text-2xl font-semibold text-[#1B4332]">
              Organizer Event Manager
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Create drives with auto-chat rooms or log before &amp; after documentation.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close organizer manager"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 pt-4">
          <div className="inline-flex p-1 rounded-xl bg-slate-100 gap-1">
            <button
              type="button"
              onClick={() => setTab('create')}
              className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer ${
                tab === 'create' ? 'bg-[#1B4332] text-white' : 'text-slate-600'
              }`}
            >
              Create Drive
            </button>
            <button
              type="button"
              onClick={() => setTab('complete')}
              className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer ${
                tab === 'complete' ? 'bg-[#1B4332] text-white' : 'text-slate-600'
              }`}
            >
              Before / After &amp; Log Impact
            </button>
          </div>
        </div>

        {tab === 'create' ? (
          <form onSubmit={handleCreateSubmit} className="p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Drive Title</label>
                <input
                  required
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Sinait Mangrove Restoration"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as DriveCategory)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm"
                >
                  <option value="Coastal Cleanup">Coastal Cleanup</option>
                  <option value="Tree/Mangrove Planting">Tree/Mangrove Planting</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Date</label>
                <input
                  type="date"
                  value={isoDate}
                  onChange={(e) => setIsoDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Time Window</label>
                <input
                  type="text"
                  value={timeLabel}
                  onChange={(e) => setTimeLabel(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Max Volunteers</label>
                <input
                  type="number"
                  min={5}
                  value={totalSpots}
                  onChange={(e) => setTotalSpots(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Municipality</label>
                <select
                  value={municipality}
                  onChange={(e) => setMunicipality(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm"
                >
                  {ILOCOS_SUR_MUNICIPALITIES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Exact Site Location</label>
                <input
                  required
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., Brgy. Sabangan Cove"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#0F766E]" />
                <span>Tap map to place meetup pin ({pinCoords.lat}, {pinCoords.lng})</span>
              </label>
              <div
                ref={pickerMapRef}
                className="w-full h-48 rounded-xl border border-slate-300 overflow-hidden z-0"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Assembly Point</label>
              <input
                type="text"
                value={assemblyPoint}
                onChange={(e) => setAssemblyPoint(e.target.value)}
                placeholder="e.g., Barangay Hall covered court"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Drive Description</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm resize-none"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Publish Drive &amp; Create Group Chat</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleCompleteSubmit} className="p-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Select Drive</label>
              <select
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm"
              >
                {events.map((evt) => (
                  <option key={evt.id} value={evt.id}>
                    {evt.title} ({evt.municipality})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Trash Collected (kg)</label>
                <input
                  type="number"
                  min={0}
                  value={trashKg}
                  onChange={(e) => setTrashKg(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Seedlings Planted</label>
                <input
                  type="number"
                  min={0}
                  value={seedlings}
                  onChange={(e) => setSeedlings(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="rounded-xl border border-dashed border-slate-300 p-4 text-center cursor-pointer hover:bg-slate-50">
                {beforePreview ? (
                  <img src={beforePreview} alt="Before preview" className="w-full h-24 object-cover rounded-lg mb-2" />
                ) : (
                  <Camera className="w-6 h-6 mx-auto text-slate-400 mb-1.5" />
                )}
                <span className="text-xs font-semibold text-slate-700 block">Upload Before Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => readImageFile(e, setBeforePreview)}
                />
              </label>

              <label className="rounded-xl border border-dashed border-[#0F766E]/50 p-4 text-center cursor-pointer hover:bg-[#ECFDF3]/50">
                {afterPreview ? (
                  <img src={afterPreview} alt="After preview" className="w-full h-24 object-cover rounded-lg mb-2" />
                ) : (
                  <Camera className="w-6 h-6 mx-auto text-[#0F766E] mb-1.5" />
                )}
                <span className="text-xs font-semibold text-[#1B4332] block">Upload After Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => readImageFile(e, setAfterPreview)}
                />
              </label>
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-[#0F766E] hover:bg-[#0D5E58] text-white text-sm font-semibold cursor-pointer"
            >
              Save Documentation &amp; Update Totals
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
