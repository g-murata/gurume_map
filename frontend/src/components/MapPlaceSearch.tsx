import React, { useState } from 'react';
import { Marker } from '@react-google-maps/api';
import axios from 'axios';
import { placeSearches } from '../urls';

const PLACE_SEARCH_ENABLED = false;

interface PlaceResult {
  id: string;
  displayName?: string;
  formattedAddress?: string;
  location: google.maps.LatLngLiteral;
}

interface MapPlaceSearchProps {
  map: google.maps.Map | null;
}

export function MapPlaceSearch({ map }: MapPlaceSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [selected, setSelected] = useState<PlaceResult>();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  async function search(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const textQuery = query.trim();
    if (!PLACE_SEARCH_ENABLED || !map || !textQuery || loading) return;

    setLoading(true);
    setResults([]);
    setSelected(undefined);
    setMessage('');

    try {
      const { data } = await axios.post<{ places: PlaceResult[] }>(placeSearches, { query: textQuery });
      setResults(data.places);
      if (!data.places.length) setMessage('候補が見つかりませんでした。');
    } catch (error) {
      if (axios.isAxiosError(error) && (error.response?.data as { error?: string } | undefined)?.error === 'monthly_limit_reached') {
        setMessage('今月の地図検索の上限に達しました。');
      } else {
        setMessage('検索できませんでした。時間をおいて再度お試しください。');
      }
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
            placeholder={PLACE_SEARCH_ENABLED ? '店名・住所で地図を検索' : '今後、お店を検索できるようになります'}
            className="min-w-0 flex-1 rounded border border-gray-300 px-2 py-1 text-sm"
            value={query}
            disabled={!PLACE_SEARCH_ENABLED || loading}
            onChange={(event) => {
              setQuery(event.target.value);
              setResults([]);
              setMessage('');
            }}
          />
          <button type="submit" disabled={!PLACE_SEARCH_ENABLED || !map || !query.trim() || loading} className="rounded bg-gray-800 px-3 py-1 text-sm text-white disabled:opacity-50">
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

