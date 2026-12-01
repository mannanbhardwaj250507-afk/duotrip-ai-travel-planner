import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin } from 'lucide-react';
import type { Destination, TripBundle } from '../shared/types.ts';

interface InteractiveMapPageProps {
  bundle: TripBundle;
  destinations: Destination[];
  onGoToDestinations: () => void;
}

type PinFilter = 'all' | 'itinerary' | 'attraction' | 'accommodation' | 'restaurant';

interface MapPinItem {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  lat: number;
  lng: number;
  color: string;
}

export function InteractiveMapPage({
  bundle,
  destinations,
  onGoToDestinations,
}: InteractiveMapPageProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const [viewScope, setViewScope] = useState<'destination' | 'global'>(
    bundle.selectedDestination ? 'destination' : 'global'
  );
  const [filter, setFilter] = useState<PinFilter>('all');
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);

  const dest = bundle.selectedDestination || bundle.matches[0]?.destination || destinations[0];

  const pins = useMemo<MapPinItem[]>(() => {
    if (viewScope === 'global') {
      return destinations.map((d) => ({
        id: d.slug,
        title: `${d.name}, ${d.country}`,
        subtitle: d.tagline,
        category: d.region,
        lat: d.lat,
        lng: d.lng,
        color: bundle.selectedDestination?.slug === d.slug ? '#14b8a6' : '#38bdf8',
      }));
    }

    if (!dest) return [];

    const items: MapPinItem[] = [];
    if (filter !== 'itinerary') {
      for (const p of dest.places) {
        if (filter !== 'all' && filter !== p.category && !(filter === 'attraction' && p.category === 'activity')) {
          continue;
        }
        items.push({
        id: p.id,
        title: p.name,
        subtitle: `${p.description} (Est. $${p.estimatedCostPerPerson}/person)`,
        category: p.category,
        lat: p.lat,
        lng: p.lng,
        color:
          p.category === 'accommodation'
            ? '#818cf8'
            : p.category === 'restaurant'
            ? '#f59e0b'
            : '#14b8a6',
      });
      }
    }

    if (bundle.itinerary && (filter === 'all' || filter === 'itinerary')) {
      for (const day of bundle.itinerary.days) {
        for (const act of day.activities) {
          items.push({
            id: `itin-${act.id}`,
            title: `Day ${day.dayNumber} · ${act.usingAlternative ? act.indoorAlternative.title : act.title}`,
            subtitle: act.locationName,
            category: 'itinerary',
            lat: act.lat,
            lng: act.lng,
            color: '#2dd4bf',
          });
        }
      }
    }

    return items;
  }, [viewScope, destinations, dest, filter, bundle.itinerary, bundle.selectedDestination]);

  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (!mapRef.current) {
      const centerLat = viewScope === 'global' ? 25 : dest?.lat ?? 35.0116;
      const centerLng = viewScope === 'global' ? 10 : dest?.lng ?? 135.7681;
      const zoom = viewScope === 'global' ? 2 : 12;

      mapRef.current = L.map(mapContainerRef.current, {
        center: [centerLat, centerLng],
        zoom,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 18,
      }).addTo(mapRef.current);

      layerGroupRef.current = L.layerGroup().addTo(mapRef.current);
    }

    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (viewScope === 'global') {
      map.setView([25, 10], 2);
    } else if (dest) {
      map.setView([dest.lat, dest.lng], 12);
    }

    for (const pin of pins) {
      const icon = L.divIcon({
        className: 'duotrip-map-pin',
        html: `<div style="width:16px;height:16px;border-radius:9999px;background:${pin.color};border:2.5px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.4);"></div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8],
      });

      const marker = L.marker([pin.lat, pin.lng], { icon });
      marker.bindPopup(
        `<div style="min-width:170px"><strong>${pin.title}</strong><br/><span style="font-size:11px;opacity:0.8">${pin.category}</span><p style="margin:4px 0 0;font-size:12px">${pin.subtitle}</p></div>`
      );
      marker.on('click', () => setSelectedPinId(pin.id));
      marker.addTo(group);
    }
  }, [pins, viewScope, dest]);

  const focusPin = (pin: MapPinItem) => {
    setSelectedPinId(pin.id);
    mapRef.current?.setView([pin.lat, pin.lng], viewScope === 'global' ? 5 : 14, { animate: true });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Interactive Destination Map
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Explore attractions, accommodations, dining spots, and planned itinerary stops on OpenStreetMap.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800">
            <button
              onClick={() => setViewScope('destination')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                viewScope === 'destination' ? 'bg-white dark:bg-[#0B1528] shadow-xs' : 'text-slate-500'
              }`}
            >
              {dest ? dest.name : 'Destination'}
            </button>
            <button
              onClick={() => setViewScope('global')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                viewScope === 'global' ? 'bg-white dark:bg-[#0B1528] shadow-xs' : 'text-slate-500'
              }`}
            >
              All 12 Destinations
            </button>
          </div>

          {!bundle.selectedDestination && (
            <button
              onClick={onGoToDestinations}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-teal-600 text-white"
            >
              Pick Trip Destination
            </button>
          )}
        </div>
      </div>

      {viewScope === 'destination' && (
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: 'All Stops' },
              { id: 'itinerary', label: 'Planned Itinerary' },
              { id: 'attraction', label: 'Attractions & Activities' },
              { id: 'accommodation', label: 'Stays' },
              { id: 'restaurant', label: 'Restaurants' },
            ] as Array<{ id: PinFilter; label: string }>
          ).map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                filter === f.id
                  ? 'border-teal-500 bg-teal-600 text-white'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1528] text-slate-600 dark:text-slate-300'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 h-[440px] lg:h-[540px] bg-slate-100 dark:bg-slate-900">
          <div ref={mapContainerRef} className="w-full h-full" />
        </div>

        <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-4 max-h-[540px] overflow-y-auto space-y-2">
          <div className="px-2 py-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            Locations ({pins.length})
          </div>
          {pins.map((pin) => (
            <button
              key={pin.id}
              onClick={() => focusPin(pin)}
              className={`w-full text-left p-3 rounded-xl border transition-colors ${
                selectedPinId === pin.id
                  ? 'border-teal-500 bg-teal-50/50 dark:bg-teal-500/10'
                  : 'border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/50'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 shrink-0 mt-0.5" style={{ color: pin.color }} />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    {pin.title}
                  </div>
                  <div className="text-[11px] capitalize text-slate-500 dark:text-slate-400">
                    {pin.category}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                    {pin.subtitle}
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
