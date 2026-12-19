import React, { useMemo, useState } from 'react';
import { Bell, CheckCircle2, Clock, MapPin, Package, Search, Truck, Wrench } from 'lucide-react';
import { CITY_HUBS } from '../data/mockLogistics';
import type { TranslationSet } from '../data/i18n';
import type { PushNotification, Shipment, ShipmentStatus } from '../types/logistics';
import { UkRouteMap } from './UkRouteMap';

interface LiveTrackingPanelProps {
  t: TranslationSet;
  shipments: Shipment[];
  notifications: PushNotification[];
  selectedTrackingCode: string;
  isAdmin: boolean;
  onSelectTrackingCode: (code: string) => void;
  onAdvanceStatus: (shipment: Shipment) => void;
}

const STATUS_ORDER: ShipmentStatus[] = [
  'confirmed',
  'picked_up',
  'in_transit',
  'out_for_delivery',
  'delivered',
];

export const LiveTrackingPanel: React.FC<LiveTrackingPanelProps> = ({
  t,
  shipments,
  notifications,
  selectedTrackingCode,
  isAdmin,
  onSelectTrackingCode,
  onAdvanceStatus,
}) => {
  const [searchInput, setSearchInput] = useState(selectedTrackingCode);
  const [notFoundCode, setNotFoundCode] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(true);

  const activeShipment = useMemo(() => {
    return (
      shipments.find((s) => s.trackingCode.toUpperCase() === selectedTrackingCode.toUpperCase()) ||
      shipments[0]
    );
  }, [shipments, selectedTrackingCode]);

  const shipmentUpdates = useMemo(() => {
    if (!activeShipment) return notifications.slice(0, 3);
    const matching = notifications.filter(
      (n) => n.trackingCode.toUpperCase() === activeShipment.trackingCode.toUpperCase()
    );
    return (matching.length > 0 ? matching : notifications).slice(0, 3);
  }, [notifications, activeShipment]);

  const statusLabels: Record<ShipmentStatus, string> = {
    confirmed: t.statusConfirmed,
    picked_up: t.statusPickedUp,
    in_transit: t.statusInTransit,
    out_for_delivery: t.statusOutForDelivery,
    delivered: t.statusDelivered,
  };

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = searchInput.trim().toUpperCase();
    const match = shipments.find((s) => s.trackingCode.toUpperCase() === cleaned);
    if (match) {
      setNotFoundCode(null);
      onSelectTrackingCode(match.trackingCode);
    } else {
      setNotFoundCode(cleaned || '—');
    }
  };

  const originCoords = useMemo(() => {
    if (activeShipment?.originCoords) return activeShipment.originCoords;
    const hub = CITY_HUBS.find((h) => h.name === activeShipment?.originCity) || CITY_HUBS[0];
    return { lat: hub.lat, lng: hub.lng };
  }, [activeShipment]);

  const destCoords = useMemo(() => {
    if (activeShipment?.destinationCoords) return activeShipment.destinationCoords;
    const hub =
      CITY_HUBS.find((h) => h.name === activeShipment?.destinationCity) || CITY_HUBS[2];
    return { lat: hub.lat, lng: hub.lng };
  }, [activeShipment]);

  const progress = (activeShipment?.progressPct ?? 0) / 100;
  const vehiclePosition = useMemo(() => {
    return {
      lat: Number((originCoords.lat + (destCoords.lat - originCoords.lat) * progress).toFixed(5)),
      lng: Number((originCoords.lng + (destCoords.lng - originCoords.lng) * progress).toFixed(5)),
    };
  }, [originCoords, destCoords, progress]);

  const currentStageIndex = activeShipment
    ? STATUS_ORDER.indexOf(activeShipment.status)
    : 0;

  return (
    <section className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight gold-shimmer float-text">
            {t.trackingTitle}
          </h1>
          <p className="text-sm font-bold text-slate-800 dark:text-amber-100 float-text mt-1">
            {t.expertTag} · {t.slogan}
          </p>
        </div>

        <form onSubmit={handleLookup} className="flex items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="h-4 w-4 text-amber-500 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t.heroTrackPlaceholder}
              className="w-full rounded-full border border-amber-400/75 bg-white/90 dark:bg-[#0B2354]/85 ps-10 pe-4 py-2.5 text-sm font-mono font-bold text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-extrabold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-lg"
          >
            {t.heroTrackButton}
          </button>
        </form>
      </div>

      {notFoundCode && (
        <div className="inline-block px-4 py-2 rounded-full bg-rose-600/90 text-white text-xs font-bold">
          {notFoundCode} not found — select an order or quote below.
        </div>
      )}

      {/* Order & Quote Chips */}
      <div className="flex flex-wrap items-center gap-2.5">
        {shipments.map((s) => {
          const isSelected = activeShipment?.id === s.id;
          const isEstimate = s.paymentStatus === 'pending';
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setSearchInput(s.trackingCode);
                setNotFoundCode(null);
                onSelectTrackingCode(s.trackingCode);
              }}
              className={`px-4 py-2 rounded-full text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                isSelected
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 shadow-md'
                  : 'border border-amber-400/65 bg-white/85 dark:bg-[#0B2354]/80 text-slate-950 dark:text-white hover:border-amber-400'
              }`}
            >
              <span className="font-mono">{s.trackingCode}</span>
              <span className="mx-1.5 opacity-60">→</span>
              <span>{s.destinationCity.split(' ')[0]}</span>
              {isEstimate && (
                <span className="ms-1.5 text-[10px] uppercase opacity-75">(Est.)</span>
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setShowMap((m) => !m)}
          className="ms-auto px-4 py-2 rounded-full border border-amber-400/65 bg-white/85 dark:bg-[#0B2354]/80 text-xs font-bold text-amber-800 dark:text-amber-300 cursor-pointer"
        >
          {showMap ? 'Hide Map' : 'Show Map'}
        </button>
      </div>

      {activeShipment && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className={`${showMap ? 'lg:col-span-6' : 'lg:col-span-12'} space-y-5`}>
            <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-amber-400/35 pb-4">
              <div>
                <div className="text-sm font-bold text-amber-700 dark:text-amber-300 float-text">
                  {activeShipment.trackingCode} · {activeShipment.customerName} ({activeShipment.weightKg} kg)
                </div>
                <h2 className="text-3xl font-extrabold text-slate-950 dark:text-white float-text mt-1">
                  {activeShipment.paymentStatus === 'pending'
                    ? 'Estimate Pending Admin'
                    : statusLabels[activeShipment.status]}
                </h2>
              </div>

              <div className="text-right">
                <div className="text-xs font-extrabold uppercase text-amber-700 dark:text-amber-300 float-text">
                  {activeShipment.paymentStatus === 'pending' ? 'Estimate Only' : 'Confirmed Price'}
                </div>
                <div className="text-3xl font-extrabold font-mono text-amber-700 dark:text-amber-300 float-text">
                  {activeShipment.paymentStatus === 'pending' ? '~' : ''}£
                  {activeShipment.estimatedCostGbp.toFixed(2)}
                </div>
                <div className="text-sm font-bold text-slate-800 dark:text-slate-100 float-text">
                  {activeShipment.etaMinutes > 0
                    ? `ETA ${activeShipment.etaMinutes} min · ${activeShipment.progressPct}%`
                    : 'Arrived & Signed'}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm float-text">
              <div className="flex items-start gap-2.5">
                <MapPin className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-extrabold uppercase text-amber-700 dark:text-amber-300">
                    {t.originLabel}
                  </div>
                  <div className="font-bold text-slate-950 dark:text-white">
                    {activeShipment.originCity}
                  </div>
                  <div className="text-xs font-medium text-slate-700 dark:text-slate-200">
                    {activeShipment.originAddress}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Truck className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-extrabold uppercase text-amber-700 dark:text-amber-300">
                    {t.destinationLabel}
                  </div>
                  <div className="font-bold text-slate-950 dark:text-white">
                    {activeShipment.destinationCity}
                  </div>
                  <div className="text-xs font-medium text-slate-700 dark:text-slate-200">
                    {activeShipment.destinationAddress}
                  </div>
                </div>
              </div>
            </div>

            {/* Milestones */}
            <ol className="space-y-2.5 border-t border-amber-400/30 pt-4">
              {STATUS_ORDER.map((stage, idx) => {
                const completed = idx <= currentStageIndex;
                const isCurrent = idx === currentStageIndex;
                return (
                  <li key={stage} className="flex items-center justify-between text-base float-text">
                    <div className="flex items-center gap-3">
                      {completed ? (
                        <CheckCircle2
                          className={`h-5 w-5 shrink-0 ${
                            isCurrent ? 'text-amber-400' : 'text-emerald-400'
                          }`}
                        />
                      ) : (
                        <Clock className="h-5 w-5 shrink-0 text-slate-400 dark:text-slate-500" />
                      )}
                      <span
                        className={
                          completed
                            ? 'font-bold text-slate-950 dark:text-white'
                            : 'font-medium text-slate-500 dark:text-slate-300'
                        }
                      >
                        {statusLabels[stage]}
                      </span>
                    </div>
                    <span className="font-mono text-sm font-bold text-amber-700 dark:text-amber-300">
                      {idx * 25}%
                    </span>
                  </li>
                );
              })}
            </ol>

            {/* Latest Live Updates Feed */}
            {shipmentUpdates.length > 0 && (
              <div className="border-t border-amber-400/30 pt-3 space-y-2 float-text">
                <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-amber-700 dark:text-amber-300">
                  <Bell className="h-3.5 w-3.5" />
                  <span>Recent Updates</span>
                </div>
                {shipmentUpdates.map((u) => (
                  <div key={u.id} className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    <span className="font-bold text-amber-700 dark:text-amber-300">{u.title}:</span>{' '}
                    <span>{u.message}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-amber-400/30 pt-4 float-text">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-amber-200">
                {activeShipment.assemblyRequired ? (
                  <Wrench className="h-4 w-4 text-amber-400 shrink-0" />
                ) : (
                  <Package className="h-4 w-4 text-amber-400 shrink-0" />
                )}
                <span>{activeShipment.assemblyPackage}</span>
              </div>

              {isAdmin && activeShipment.status !== 'delivered' && (
                <button
                  type="button"
                  onClick={() => onAdvanceStatus(activeShipment)}
                  className="px-7 py-3 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-sm font-extrabold text-slate-950 transition-colors cursor-pointer shadow-lg"
                >
                  {t.advanceMilestone}
                </button>
              )}
            </div>
          </div>

          {/* Live UK Google Map */}
          {showMap && (
            <div className="lg:col-span-6 space-y-2">
              <UkRouteMap
                origin={originCoords}
                destination={destCoords}
                originLabel={activeShipment.originCity.split(' ')[0]}
                destinationLabel={activeShipment.destinationCity.split(' ')[0]}
                vehiclePosition={vehiclePosition}
                vehicleLabel={activeShipment.driverName}
                heightClass="h-[320px] sm:h-[370px]"
              />
              <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-amber-200 float-text px-1">
                <span>Driver: {activeShipment.driverName}</span>
                <span className="font-mono">{activeShipment.distanceKm} km UK Route</span>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
