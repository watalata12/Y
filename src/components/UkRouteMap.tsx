import React, { useEffect, useRef } from 'react';
import {
  AdvancedMarker,
  Map as GoogleMap,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import type { LatLngPoint } from '../types/logistics';

export interface RouteMetrics {
  distanceKm: number;
  durationMinutes: number;
}

interface UkRouteMapProps {
  origin?: LatLngPoint;
  destination?: LatLngPoint;
  originLabel?: string;
  destinationLabel?: string;
  vehiclePosition?: LatLngPoint;
  vehicleLabel?: string;
  extraPins?: { id: string; position: LatLngPoint; label: string; plate?: string }[];
  onMapClick?: (coords: LatLngPoint) => void;
  onRouteCalculated?: (metrics: RouteMetrics) => void;
  heightClass?: string;
}

type ComputeRoutesPromise = ReturnType<typeof google.maps.routes.Route.computeRoutes>;

const RoutePolylineController: React.FC<{
  origin?: LatLngPoint;
  destination?: LatLngPoint;
  onRouteCalculated?: (metrics: RouteMetrics) => void;
}> = ({ origin, destination, onRouteCalculated }) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: ComputeRoutesPromise } | null>(null);
  const onRouteRef = useRef(onRouteCalculated);

  useEffect(() => {
    onRouteRef.current = onRouteCalculated;
  });

  const oLat = origin?.lat ?? 0;
  const oLng = origin?.lng ?? 0;
  const dLat = destination?.lat ?? 0;
  const dLng = destination?.lng ?? 0;
  const hasEndpoints = Boolean(origin && destination);

  useEffect(() => {
    if (!routesLib || !map || !hasEndpoints) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      return;
    }

    const requestKey = `${oLat.toFixed(4)},${oLng.toFixed(4)}->${dLat.toFixed(4)},${dLng.toFixed(4)}`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    const reusesInFlight = inFlightRef.current?.key === requestKey;
    let activePromise: ComputeRoutesPromise;

    if (reusesInFlight && inFlightRef.current) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;

      const request: google.maps.routes.ComputeRoutesRequest = {
        origin: { lat: oLat, lng: oLng },
        destination: { lat: dLat, lng: dLng },
        travelMode: 'DRIVING' as google.maps.TravelModeString,
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      };

      activePromise = routesLib.Route.computeRoutes(request);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        if (!routes || routes.length === 0) return;

        const route = routes[0];
        const newPolylines = route.createPolylines();
        newPolylines.forEach((polyline: google.maps.Polyline) => {
          polyline.setOptions({
            strokeColor: '#F5C542',
            strokeOpacity: 0.95,
            strokeWeight: 5,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (route.viewport) {
          map.fitBounds(route.viewport, 48);
        }

        if (route.distanceMeters && route.durationMillis && onRouteRef.current) {
          onRouteRef.current({
            distanceKm: Math.max(1, Math.round(route.distanceMeters / 1000)),
            durationMinutes: Math.max(5, Math.round(route.durationMillis / 60000)),
          });
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('OVER_QUERY_LIMIT')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        console.error('Route computation failed:', err);
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, hasEndpoints, oLat, oLng, dLat, dLng]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
};

export const UkRouteMap: React.FC<UkRouteMapProps> = ({
  origin,
  destination,
  originLabel = 'Pickup',
  destinationLabel = 'Delivery',
  vehiclePosition,
  vehicleLabel = 'Driver',
  extraPins = [],
  onMapClick,
  onRouteCalculated,
  heightClass = 'h-[340px]',
}) => {
  return (
    <div className={`w-full ${heightClass} relative rounded-lg overflow-hidden border border-amber-400/30`}>
      <GoogleMap
        defaultCenter={{ lat: 53.35, lng: -2.0 }}
        defaultZoom={6}
        mapId="DEMO_MAP_ID"
        gestureHandling="greedy"
        disableDefaultUI={false}
        streetViewControl={false}
        mapTypeControl={false}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        onClick={(e) => {
          if (onMapClick && e.detail.latLng) {
            onMapClick({
              lat: Number(e.detail.latLng.lat.toFixed(5)),
              lng: Number(e.detail.latLng.lng.toFixed(5)),
            });
          }
        }}
        className="w-full h-full"
      >
        <RoutePolylineController
          origin={origin}
          destination={destination}
          onRouteCalculated={onRouteCalculated}
        />

        {origin && (
          <AdvancedMarker position={origin} title={originLabel}>
            <div className="px-2 py-1 rounded-md bg-emerald-500 text-slate-950 text-[11px] font-bold shadow-lg border border-white">
              A · {originLabel}
            </div>
          </AdvancedMarker>
        )}

        {destination && (
          <AdvancedMarker position={destination} title={destinationLabel}>
            <div className="px-2 py-1 rounded-md bg-amber-400 text-slate-950 text-[11px] font-bold shadow-lg border border-slate-950">
              B · {destinationLabel}
            </div>
          </AdvancedMarker>
        )}

        {vehiclePosition && (
          <AdvancedMarker position={vehiclePosition} title={vehicleLabel}>
            <div className="h-7 w-7 rounded-full bg-amber-400 border-2 border-slate-950 shadow-xl flex items-center justify-center text-xs font-extrabold text-slate-950">
              Y
            </div>
          </AdvancedMarker>
        )}

        {extraPins.map((pin) => (
          <AdvancedMarker key={pin.id} position={pin.position} title={pin.label}>
            <div className="px-2 py-1 rounded-md bg-[#06132E] text-amber-300 text-[11px] font-bold shadow-lg border border-amber-400">
              {pin.plate || 'Y'} · {pin.label}
            </div>
          </AdvancedMarker>
        ))}
      </GoogleMap>
    </div>
  );
};
