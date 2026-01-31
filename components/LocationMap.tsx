'use client';

import { useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';

type Props = {
  /** Place name (e.g. district) to show on the map */
  locationName: string;
  /** Country for geocoding, default India */
  country?: string;
  /** Height of the map in pixels */
  height?: number;
  /** Optional CSS class for the container */
  className?: string;
};

export default function LocationMap({
  locationName,
  country = 'India',
  height = 280,
  className = '',
}: Props) {
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!locationName?.trim()) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    const params = new URLSearchParams({ district: locationName.trim() });
    if (country) params.set('country', country);

    fetch(`/api/geocode?${params.toString()}`)
      .then((res) => {
        if (!res.ok) return res.json().then((d) => { throw new Error(d.error || 'Geocode failed'); });
        return res.json();
      })
      .then((data) => {
        if (!cancelled && data?.lat != null && data?.lng != null) {
          setCoords({ lat: data.lat, lng: data.lng });
        } else if (!cancelled) {
          setError('Location not found');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Could not load location');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [locationName, country]);

  if (!locationName?.trim()) {
    return (
      <div className={`rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center text-slate-500 ${className}`} style={{ height }}>
        <span className="flex items-center gap-2">
          <MapPin className="w-5 h-5" />
          Set your district to see your location
        </span>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={`rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center ${className}`} style={{ height }}>
        <p className="text-slate-500">Loading map...</p>
      </div>
    );
  }

  if (error || !coords) {
    return (
      <div className={`rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center text-slate-600 ${className}`} style={{ height }}>
        <span className="flex items-center gap-2">
          <MapPin className="w-5 h-5 text-slate-400" />
          {error || 'Location not found'}
        </span>
      </div>
    );
  }

  const delta = 0.04;
  const bbox = [
    coords.lng - delta,
    coords.lat - delta,
    coords.lng + delta,
    coords.lat + delta,
  ].join(',');

  const embedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${coords.lat},${coords.lng}`;

  return (
    <div className={`overflow-hidden rounded-lg border border-slate-200 bg-slate-50 ${className}`}>
      <iframe
        title={`Map of ${locationName}`}
        src={embedUrl}
        className="w-full border-0"
        style={{ height }}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
      <div className="px-3 py-2 border-t border-slate-200 bg-white flex items-center gap-2 text-sm text-slate-600">
        <MapPin className="w-4 h-4 text-green-600 shrink-0" />
        <span>{locationName}{country ? `, ${country}` : ''}</span>
      </div>
    </div>
  );
}
