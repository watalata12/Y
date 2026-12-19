import React from 'react';
import { MapPin, Phone, Star } from 'lucide-react';
import type { TranslationSet } from '../data/i18n';
import type { DriverUnit, Shipment } from '../types/logistics';
import { UkRouteMap } from './UkRouteMap';

interface DriverFleetPanelProps {
  t: TranslationSet;
  drivers: DriverUnit[];
  shipments: Shipment[];
  isAdmin: boolean;
  onAdvanceShipment: (shipment: Shipment) => void;
  onPingDriver: (driver: DriverUnit) => void;
}

export const DriverFleetPanel: React.FC<DriverFleetPanelProps> = ({
  t,
  drivers,
  shipments,
  isAdmin,
  onAdvanceShipment,
  onPingDriver,
}) => {
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight gold-shimmer float-text">
          {t.driversTitle}
        </h1>
        <p className="text-sm font-bold text-slate-800 dark:text-amber-100 float-text mt-1">
          {t.driversSubtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-6 divide-y divide-amber-400/30">
          {drivers.map((driver) => {
            const assignedShipment = shipments.find(
              (s) => s.trackingCode === driver.activeTrackingCode
            );
            return (
              <div
                key={driver.id}
                className="py-4 first:pt-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4 float-text"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-lg font-extrabold text-slate-950 dark:text-white">
                      {driver.name}
                    </span>
                    <span className="text-xs font-mono font-bold text-amber-700 dark:text-amber-300">
                      ({driver.plateNumber})
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-sm font-bold text-amber-500">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {driver.rating.toFixed(1)}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    {driver.vehicle} · {driver.completedDeliveries} jobs
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-sm text-slate-800 dark:text-amber-100">
                    <MapPin className="h-4 w-4 text-amber-500 shrink-0" />
                    <span className="font-bold">{driver.currentCity}</span>
                    {assignedShipment && (
                      <span className="font-mono text-amber-700 dark:text-amber-300 font-bold">
                        · {assignedShipment.trackingCode} ({assignedShipment.progressPct}%)
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onPingDriver(driver)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-amber-400/70 bg-white/85 dark:bg-[#0B2354]/80 text-sm font-bold text-slate-950 dark:text-amber-200 hover:bg-amber-400/20 cursor-pointer"
                  >
                    <Phone className="h-3.5 w-3.5 text-amber-500" />
                    <span>Ping GPS</span>
                  </button>
                  {isAdmin && assignedShipment && assignedShipment.status !== 'delivered' && (
                    <button
                      type="button"
                      onClick={() => onAdvanceShipment(assignedShipment)}
                      className="px-4 py-2 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 text-sm font-extrabold cursor-pointer"
                    >
                      {t.advanceMilestone}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-6">
          <UkRouteMap
            extraPins={drivers.map((d) => ({
              id: d.id,
              position: { lat: d.lat, lng: d.lng },
              label: d.name.split(' ')[0],
              plate: d.plateNumber,
            }))}
            heightClass="h-[340px] sm:h-[390px]"
          />
        </div>
      </div>
    </section>
  );
};
