import React, { useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { Crosshair, MapPin, Search } from 'lucide-react';
import { useAutocompleteSuggestions } from '../hooks/useAutocompleteSuggestions';
import type { LatLngPoint } from '../types/logistics';

interface UkPlacePickerProps {
  label: string;
  placeholder: string;
  selectedLabel: string;
  isPickingOnMap: boolean;
  onTogglePickOnMap: () => void;
  onSelectLocation: (result: { address: string; cityName: string; coords: LatLngPoint }) => void;
}

export const UkPlacePicker: React.FC<UkPlacePickerProps> = ({
  label,
  placeholder,
  selectedLabel,
  isPickingOnMap,
  onTogglePickOnMap,
  onSelectLocation,
}) => {
  const placesLib = useMapsLibrary('places');
  const [queryText, setQueryText] = useState('');
  const [open, setOpen] = useState(false);

  const { suggestions, isLoading, error, retry, resetSession } =
    useAutocompleteSuggestions(queryText, ['gb']);

  const handleSelectSuggestion = async (
    suggestion: google.maps.places.AutocompleteSuggestion
  ) => {
    if (!placesLib || !suggestion.placePrediction) return;
    const place = suggestion.placePrediction.toPlace();
    try {
      await place.fetchFields({
        fields: ['displayName', 'formattedAddress', 'location'],
      });
      if (place.location) {
        const coords = {
          lat: Number(place.location.lat().toFixed(5)),
          lng: Number(place.location.lng().toFixed(5)),
        };
        const formatted =
          place.formattedAddress || place.displayName || suggestion.placePrediction.text.text;
        const cityPart = place.displayName || formatted.split(',')[0] || 'UK Location';
        onSelectLocation({
          address: formatted.slice(0, 190),
          cityName: cityPart.slice(0, 100),
          coords,
        });
        setQueryText('');
        setOpen(false);
        resetSession();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      console.error('Place fetchFields failed:', err);
    }
  };

  return (
    <div className="space-y-1.5 relative">
      <div className="flex items-center justify-between gap-2">
        <label className="text-sm font-bold text-slate-950 dark:text-amber-300 float-text">
          {label}
        </label>
        <button
          type="button"
          onClick={onTogglePickOnMap}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
            isPickingOnMap
              ? 'bg-amber-400 text-slate-950'
              : 'border border-amber-400/70 bg-white/85 dark:bg-[#0B2354]/80 text-amber-800 dark:text-amber-300 hover:bg-amber-400/20'
          }`}
        >
          <Crosshair className="h-3.5 w-3.5" />
          <span>{isPickingOnMap ? 'Tap Map Now' : 'Tap Map'}</span>
        </button>
      </div>

      <div className="relative">
        <Search className="h-4 w-4 text-amber-500 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={queryText}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQueryText(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          className="w-full rounded-full border border-amber-400/75 bg-white/90 dark:bg-[#0B2354]/85 ps-10 pe-4 py-2.5 text-sm text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-400"
        />
      </div>

      {open && (suggestions.length > 0 || isLoading || error) && (
        <div className="absolute z-40 inset-x-0 mt-1 rounded-xl border border-amber-400/65 bg-white dark:bg-[#09204E] shadow-2xl max-h-52 overflow-y-auto">
          {isLoading && (
            <div className="px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
              Searching UK...
            </div>
          )}
          {error && (
            <div className="px-3 py-2 text-xs text-rose-500 flex items-center justify-between">
              <span>Search unavailable.</span>
              <button
                type="button"
                onClick={retry}
                className="underline font-bold text-amber-600 dark:text-amber-400 cursor-pointer"
              >
                Try Again
              </button>
            </div>
          )}
          {suggestions.map((suggestion) => {
            const pred = suggestion.placePrediction;
            if (!pred) return null;
            return (
              <button
                key={pred.placeId || pred.text.text}
                type="button"
                onClick={() => void handleSelectSuggestion(suggestion)}
                className="w-full text-left px-3 py-2.5 text-sm text-slate-950 dark:text-white hover:bg-amber-400/20 border-b border-slate-200 dark:border-slate-800 last:border-b-0 flex items-start gap-2 cursor-pointer"
              >
                <MapPin className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                <span>{pred.text.text}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="text-xs font-bold text-slate-800 dark:text-amber-100 truncate float-text">
        {selectedLabel}
      </div>
    </div>
  );
};
