import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Camera, CheckCircle2, MapPin, PlusCircle, Share2, Trash2, Users, X } from 'lucide-react';
import { ILOCOS_SUR_MUNICIPALITIES } from '../data/seedData';
import { DrivePrefillData } from '../data/priorityAreas';
import { CreateEventInput } from '../hooks/useAdvocacyStore';
import { isCoverageRestricted, MUNICIPALITY_COORDS } from '../lib/coverage';
import { safeFlyTo } from '../lib/leafletSafe';
import { DriveCategory, DriveEvent, UserProfile } from '../types/advocacy';

interface OrganizerManagerModalProps {
  isOpen: boolean;
  events: DriveEvent[];
  availableGroups: string[];
  activeMunicipalities?: string[];
  currentUser: UserProfile | null;
  prefill?: DrivePrefillData | null;
  onClose: () => void;
  onCreateEvent: (input: CreateEventInput) => Promise<DriveEvent | null>;
  onShareEvent: (event: DriveEvent) => void;
  onDeleteEvent: (eventId: string) => Promise<boolean>;
  onCompleteEvent: (
    eventId: string,
    payload: {
      trashKg: number;
      seedlings: number;
      beforeImageUrl?: string;
      afterImageUrl?: string;
    }
  ) => Promise<boolean>;
  onUploadImage: (bucket: 'event-photos', folder: string, file: File) => Promise<string>;
  onNotify: (msg: string) => void;
}

export function OrganizerManagerModal({
  isOpen,
  events,
  availableGroups,
  activeMunicipalities = [],
  currentUser,
  prefill = null,
  onClose,
  onCreateEvent,
  onShareEvent,
  onDeleteEvent,
  onCompleteEvent,
  onUploadImage,
  onNotify,
}: OrganizerManagerModalProps) {
  const coverageRestricted = isCoverageRestricted(activeMunicipalities);
  const defaultMunicipality = coverageRestricted ? activeMunicipalities[0] : 'Vigan City';
  const defaultCoords = MUNICIPALITY_COORDS[defaultMunicipality] ?? {
    lat: 17.5747,
    lng: 120.3869,
    zoom: 12,
  };
  const selectableMunicipalities = coverageRestricted
    ? Array.from(
        new Set([
          ...activeMunicipalities,
          ...(prefill?.municipality ? [prefill.municipality] : []),
        ])
      )
    : ILOCOS_SUR_MUNICIPALITIES;

  const [tab, setTab] = useState<'create' | 'complete' | 'manage'>('create');
  const [justCreated, setJustCreated] = useState<DriveEvent | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DriveCategory>('Coastal Cleanup');
  const [leadGroup, setLeadGroup] = useState('');
  const [isoDate, setIsoDate] = useState('2027-03-14');
  const [timeLabel, setTimeLabel] = useState('6:00 AM – 9:30 AM');
  const [municipality, setMunicipality] = useState(defaultMunicipality);
  const [location, setLocation] = useState('');
  const [assemblyPoint, setAssemblyPoint] = useState('');
  const [totalSpots, setTotalSpots] = useState('50');
  const [description, setDescription] = useState('');
  const [pinCoords, setPinCoords] = useState<{ lat: number; lng: number }>({
    lat: defaultCoords.lat,
    lng: defaultCoords.lng,
  });

  const [selectedEventId, setSelectedEventId] = useState(events[0]?.id ?? '');
  const [trashKg, setTrashKg] = useState('120');
  const [seedlings, setSeedlings] = useState('0');
  const [beforeFile, setBeforeFile] = useState<File | null>(null);
  const [afterFile, setAfterFile] = useState<File | null>(null);
  const [beforePreview, setBeforePreview] = useState<string | undefined>(undefined);
  const [afterPreview, setAfterPreview] = useState<string | undefined>(undefined);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [pickerBasemap, setPickerBasemap] = useState<'map' | 'satellite'>('satellite');

  const pickerMapRef = useRef<HTMLDivElement | null>(null);
  const pickerLayerRef = useRef<L.TileLayer | null>(null);
  const pickerLabelsRef = useRef<L.TileLayer | null>(null);
  const pickerInstanceRef = useRef<L.Map | null>(null);

  const pickerMarkerRef = useRef<L.CircleMarker | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setJustCreated(null);
      return;
    }
    if (prefill) {
      setTab('create');
      setJustCreated(null);
      setTitle(prefill.title);
      setCategory(prefill.category);
      setMunicipality(prefill.municipality);
      setLocation(prefill.location);
      setAssemblyPoint(prefill.assemblyPoint);
      setDescription(prefill.description);
      setPinCoords({ lat: prefill.latitude, lng: prefill.longitude });
    } else {
      setMunicipality(defaultMunicipality);
      setPinCoords({ lat: defaultCoords.lat, lng: defaultCoords.lng });
    }
    if (currentUser?.groupName && !leadGroup) {
      setLeadGroup(currentUser.groupName);
    }
  }, [isOpen, prefill, currentUser?.groupName, defaultMunicipality, defaultCoords.lat, defaultCoords.lng]);

  useEffect(() => {
    if (!isOpen || tab !== 'create' || justCreated || !pickerMapRef.current) return;

    const initialLat = prefill ? prefill.latitude : defaultCoords.lat;
    const initialLng = prefill ? prefill.longitude : defaultCoords.lng;

    const map = L.map(pickerMapRef.current, {
      center: [initialLat, initialLng],
      zoom: prefill ? 14 : coverageRestricted ? Math.max(defaultCoords.zoom, 12) : 11,
      scrollWheelZoom: false,
    });

    const marker = L.circleMarker([initialLat, initialLng], {
      radius: 9,
      color: '#FFFFFF',
      weight: 2.5,
      fillColor: '#1B4332',
      fillOpacity: 1,
    }).addTo(map);
    pickerMarkerRef.current = marker;

    map.on('click', (e: L.LeafletMouseEvent) => {
      const next = { lat: Number(e.latlng.lat.toFixed(5)), lng: Number(e.latlng.lng.toFixed(5)) };
      setPinCoords(next);
      marker.setLatLng([next.lat, next.lng]);
    });

    pickerInstanceRef.current = map;
    setTimeout(() => map.invalidateSize(), 150);

    return () => {
      map.remove();
      pickerInstanceRef.current = null;
      pickerMarkerRef.current = null;
      pickerLayerRef.current = null;
      pickerLabelsRef.current = null;
    };
  }, [
    isOpen,
    tab,
    justCreated,
    prefill,
    coverageRestricted,
    defaultCoords.lat,
    defaultCoords.lng,
    defaultCoords.zoom,
  ]);

  useEffect(() => {
    const map = pickerInstanceRef.current;
    if (!map) return;

    if (pickerLayerRef.current) {
      map.removeLayer(pickerLayerRef.current);
      pickerLayerRef.current = null;
    }
    if (pickerLabelsRef.current) {
      map.removeLayer(pickerLabelsRef.current);
      pickerLabelsRef.current = null;
    }

    if (pickerBasemap === 'satellite') {
      pickerLayerRef.current = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Imagery &copy; Esri',
          maxNativeZoom: 18,
          maxZoom: 21,
        }
      ).addTo(map);
      pickerLayerRef.current.bringToBack();
      pickerLabelsRef.current = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        { maxNativeZoom: 18, maxZoom: 21, opacity: 0.9 }
      ).addTo(map);
    } else {
      pickerLayerRef.current = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Tiles &copy; Esri',
          maxNativeZoom: 18,
          maxZoom: 21,
          className: 'ugat-tiles-modern',
        }
      ).addTo(map);
      pickerLayerRef.current.bringToBack();
    }
  }, [pickerBasemap, isOpen, tab, justCreated, prefill]);

  if (!isOpen || !currentUser) return null;

  const manageableEvents =
    currentUser.role === 'admin'
      ? events
      : events.filter((e) => e.createdBy === currentUser.id);

  const pickPhoto = (
    e: ChangeEvent<HTMLInputElement>,
    setFile: (f: File) => void,
    setPreview: (url: string) => void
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
    setFile(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !location.trim() || saving) {
      onNotify('Please enter both a drive title and location.');
      return;
    }
    try {
      setSaving(true);
      const dateObj = new Date(`${isoDate}T06:00:00`);
      const dateLabel = Number.isNaN(dateObj.getTime())
        ? isoDate
        : new Intl.DateTimeFormat('en-PH', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          }).format(dateObj);

      const created = await onCreateEvent({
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
        leadGroup: leadGroup.trim(),
      });

      if (created) {
        onNotify(
          created.leadGroup
            ? `Created "${created.title}" led by ${created.leadGroup} — group added to the volunteer list!`
            : `Created "${created.title}" and its group chat!`
        );
        setTitle('');
        setLocation('');
        setAssemblyPoint('');
        setDescription('');
        setLeadGroup(currentUser.groupName || '');
        setJustCreated(created);
      }
    } catch (err: unknown) {
      onNotify(err instanceof Error ? err.message : 'Unable to create drive.');
    } finally {
      setSaving(false);
    }
  };

  const handleCompleteSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedEventId || saving) return;
    try {
      setSaving(true);
      const beforeUrl = beforeFile
        ? await onUploadImage('event-photos', `${selectedEventId}/before`, beforeFile)
        : undefined;
      const afterUrl = afterFile
        ? await onUploadImage('event-photos', `${selectedEventId}/after`, afterFile)
        : undefined;

      const ok = await onCompleteEvent(selectedEventId, {
        trashKg: Number(trashKg) || 0,
        seedlings: Number(seedlings) || 0,
        beforeImageUrl: beforeUrl,
        afterImageUrl: afterUrl,
      });
      if (ok) {
        onNotify('Before/after photos & impact numbers saved!');
        setBeforeFile(null);
        setAfterFile(null);
        setBeforePreview(undefined);
        setAfterPreview(undefined);
        onClose();
      }
    } catch (err: unknown) {
      onNotify(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async (eventId: string) => {
    const ok = await onDeleteEvent(eventId);
    setConfirmDeleteId(null);
    onNotify(ok ? 'Drive removed.' : 'You can only remove drives you created.');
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
              Create &amp; Manage Drives
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Every signed-in Volunteer / Organizer can host drives, upload photos, and manage their posts.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drive manager"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 pt-4">
          <div className="inline-flex flex-wrap p-1 rounded-xl bg-slate-100 gap-1">
            <button
              type="button"
              onClick={() => setTab('create')}
              className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer ${
                tab === 'create' ? 'bg-[#1B4332] text-white' : 'text-slate-600'
              }`}
            >
              Add Drive
            </button>
            <button
              type="button"
              onClick={() => setTab('complete')}
              className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer ${
                tab === 'complete' ? 'bg-[#1B4332] text-white' : 'text-slate-600'
              }`}
            >
              Photos &amp; Tally
            </button>
            <button
              type="button"
              onClick={() => setTab('manage')}
              className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer ${
                tab === 'manage' ? 'bg-[#1B4332] text-white' : 'text-slate-600'
              }`}
            >
              Manage Drives ({manageableEvents.length})
            </button>
          </div>
        </div>

        {tab === 'create' && justCreated && (
          <div className="p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#D8F3DC] text-[#1B4332] inline-flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h4 className="font-display text-2xl font-semibold text-[#1B4332]">
              Drive Published!
            </h4>
            <p className="text-sm text-slate-600 max-w-sm mx-auto leading-relaxed">
              <strong>{justCreated.title}</strong>
              {justCreated.leadGroup ? (
                <>
                  {' '}
                  (led by <strong>{justCreated.leadGroup}</strong>)
                </>
              ) : null}{' '}
              is now live with its own private group chat.
              {justCreated.leadGroup
                ? ' Your group is now available for volunteers to select in their profile!'
                : ' Share it on Facebook or Instagram to invite volunteers right away.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  const evt = justCreated;
                  setJustCreated(null);
                  onClose();
                  onShareEvent(evt);
                }}
                className="min-h-[44px] px-5 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>Share to Social Media</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setJustCreated(null);
                  onClose();
                }}
                className="min-h-[44px] px-5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}

        {tab === 'create' && !justCreated && (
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

            <div>
              <label
                htmlFor="drive-lead-group"
                className="block text-xs font-medium text-slate-600 mb-1 flex items-center gap-1.5"
              >
                <Users className="w-3.5 h-3.5 text-[#0F766E]" />
                <span>
                  Lead Group / Organization{' '}
                  <span className="text-slate-400 font-normal">(optional — leave blank for individual)</span>
                </span>
              </label>
              <input
                id="drive-lead-group"
                type="text"
                list="available-lead-groups"
                maxLength={120}
                value={leadGroup}
                onChange={(e) => setLeadGroup(e.target.value)}
                placeholder="e.g., SK Cabugao Youth, Bantay Eco Advocates"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
              />
              <datalist id="available-lead-groups">
                {availableGroups.map((grp) => (
                  <option key={grp} value={grp} />
                ))}
              </datalist>
              <p className="mt-1 text-[11px] text-slate-500">
                Any group name you enter is added to the volunteer group list so members can assign it to their profile and filter Measured Progress.
              </p>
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
                  onChange={(e) => {
                    const nextMun = e.target.value;
                    setMunicipality(nextMun);
                    const target = MUNICIPALITY_COORDS[nextMun];
                    if (target) {
                      setPinCoords({ lat: target.lat, lng: target.lng });
                      pickerMarkerRef.current?.setLatLng([target.lat, target.lng]);
                      safeFlyTo(pickerInstanceRef.current, target.lat, target.lng, target.zoom, {
                        duration: 0.6,
                      });
                    }
                  }}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm"
                >
                  {selectableMunicipalities.map((m) => (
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
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#0F766E]" />
                  <span>Tap map to set pin ({pinCoords.lat}, {pinCoords.lng})</span>
                </label>
                <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setPickerBasemap('satellite')}
                    className={`px-2 py-1 rounded-md cursor-pointer ${
                      pickerBasemap === 'satellite' ? 'bg-[#1B4332] text-white' : 'text-slate-600'
                    }`}
                  >
                    Satellite
                  </button>
                  <button
                    type="button"
                    onClick={() => setPickerBasemap('map')}
                    className={`px-2 py-1 rounded-md cursor-pointer ${
                      pickerBasemap === 'map' ? 'bg-[#1B4332] text-white' : 'text-slate-600'
                    }`}
                  >
                    Map
                  </button>
                </div>
              </div>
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
              disabled={saving}
              className="w-full min-h-[48px] rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{saving ? 'Publishing...' : 'Publish Drive & Create Group Chat'}</span>
            </button>
          </form>
        )}

        {tab === 'complete' && (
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
                <span className="text-xs font-semibold text-slate-700 block">Before Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => pickPhoto(e, setBeforeFile, setBeforePreview)}
                />
              </label>

              <label className="rounded-xl border border-dashed border-[#0F766E]/50 p-4 text-center cursor-pointer hover:bg-[#ECFDF3]/50">
                {afterPreview ? (
                  <img src={afterPreview} alt="After preview" className="w-full h-24 object-cover rounded-lg mb-2" />
                ) : (
                  <Camera className="w-6 h-6 mx-auto text-[#0F766E] mb-1.5" />
                )}
                <span className="text-xs font-semibold text-[#1B4332] block">After Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => pickPhoto(e, setAfterFile, setAfterPreview)}
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[48px] rounded-xl bg-[#0F766E] hover:bg-[#0D5E58] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Uploading...' : 'Save Documentation & Update Totals'}
            </button>
          </form>
        )}

        {tab === 'manage' && (
          <div className="p-6 space-y-3">
            {manageableEvents.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-8">
                {currentUser.role === 'admin'
                  ? 'No drives available to remove.'
                  : 'You have not created any drives yet. Create a drive and you can manage or delete it anytime here.'}
              </p>
            ) : (
              manageableEvents.map((evt) => (
                <div
                  key={evt.id}
                  className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#1B4332]">{evt.title}</p>
                    <p className="text-xs text-slate-500">
                      {evt.dateLabel} · {evt.municipality}
                      {evt.leadGroup ? ` · Led by ${evt.leadGroup}` : ' · Individual-led'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => onShareEvent(evt)}
                      className="min-h-[38px] px-3 rounded-lg bg-[#ECFDF3] border border-[#D8F3DC] text-[#1B4332] hover:bg-[#D8F3DC] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Share</span>
                    </button>

                    {confirmDeleteId === evt.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleConfirmDelete(evt.id)}
                          className="min-h-[38px] px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
                        >
                          Confirm Remove
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[38px] px-3 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium cursor-pointer"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(evt.id)}
                        className="min-h-[38px] px-3 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete Drive</span>
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
