import React, { useState } from 'react';
import { Marker } from '@react-google-maps/api';

interface PlaceResult {
  id: string;
  displayName?: string;
  formattedAddress?: string;
  location?: google.maps.LatLng;
}

interface PlacesLibrary {
  Place: {
    searchByText(request: {
      textQuery: string;
      fields: string[];
      locationRestriction: google.maps.LatLngBoundsLiteral;
      language: string;
      maxResultCount: number;
    }): Promise<{ places: PlaceResult[] }>;
  };
}

interface MapPlaceSearchProps {
  map: google.maps.Map | null;
  bounds: google.maps.LatLngBoundsLiteral;
}

export function MapPlaceSearch({ map, bounds }: MapPlaceSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [selected, setSelected] = useState<PlaceResult>();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  async function search(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const textQuery = query.trim();
    if (!map || !textQuery || loading) return;

    setLoading(true);
    setResults([]);
    setSelected(undefined);
    setMessage('');

    try {
      // The installed Maps type definitions predate dynamic library imports.
      const maps = window.google.maps as typeof google.maps & {
        importLibrary(name: 'places'): Promise<PlacesLibrary>;
      };
      const { Place } = await maps.importLibrary('places');
      const { places } = await Place.searchByText({
        textQuery,
        fields: ['id', 'displayName', 'formattedAddress', 'location'],
        locationRestriction: bounds,
        language: 'ja',
        maxResultCount: 5,
      });
      const candidates = places.filter((place) => place.location);
      setResults(candidates);
      if (!candidates.length) setMessage('候補が見つかりませんでした。');
    } catch {
      setMessage('検索できませんでした。時間をおいて再度お試しください。');
    } finally {
      setLoading(false);
    }
  }

  function select(place: PlaceResult) {
    if (!map || !place.location) return;

    map.panTo(place.location);
    setSelected(place);
    setResults([]);
    setMessage('位置を確認し、登録する場所を地図上でクリックしてください。');
  }

  return (
    <>
      <div className="absolute left-3 right-3 top-14 z-10 max-w-sm space-y-2">
        <form onSubmit={search} className="flex gap-2 rounded-lg bg-white p-2 shadow-md">
          <input
            type="search"
            aria-label="地図で店名・住所を検索"
            placeholder="店名・住所で地図を検索"
            className="min-w-0 flex-1 rounded border border-gray-300 px-2 py-1 text-sm"
            value={query}
            disabled={loading}
            onChange={(event) => {
              setQuery(event.target.value);
              setResults([]);
              setMessage('');
            }}
          />
          <button type="submit" disabled={!map || !query.trim() || loading} className="rounded bg-gray-800 px-3 py-1 text-sm text-white disabled:opacity-50">
            {loading ? '検索中…' : '検索'}
          </button>
        </form>
        {results.length > 0 && (
          <ul aria-label="地図検索の候補" className="max-h-48 divide-y overflow-auto rounded-lg bg-white shadow-md">
            {results.map((place) => (
              <li key={place.id}>
                <button type="button" onClick={() => select(place)} className="block w-full px-3 py-2 text-left hover:bg-gray-100">
                  <span className="block text-sm font-semibold">{place.displayName || place.formattedAddress}</span>
                  {place.displayName && <span className="block text-xs text-gray-600">{place.formattedAddress}</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
        {message && <p role="status" className="rounded-lg bg-white px-3 py-2 text-sm shadow-md">{message}</p>}
      </div>
      {selected?.location && <Marker position={selected.location} clickable={false} title={selected.displayName} />}
    </>
  );
}

