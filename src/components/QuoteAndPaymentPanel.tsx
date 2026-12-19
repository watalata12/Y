import React, { useMemo, useState } from 'react';
import { CheckCircle2, CreditCard, Lock, Send, Sparkles } from 'lucide-react';
import {
  ASSEMBLY_PACKAGES,
  CITY_HUBS,
  calculateCostEstimate,
  INITIAL_DRIVERS,
} from '../data/mockLogistics';
import type { TranslationSet } from '../data/i18n';
import type { LatLngPoint, ServiceTier, Shipment } from '../types/logistics';
import { UkPlacePicker } from './UkPlacePicker';
import { UkRouteMap, type RouteMetrics } from './UkRouteMap';

interface QuoteAndPaymentPanelProps {
  t: TranslationSet;
  userId: string;
  userName: string;
  isGuest: boolean;
  onCreateOrder: (shipment: Shipment) => Promise<void>;
}

interface DispatchAdvisory {
  recommendedVehicle: string;
  corridorNote: string;
  checklist: string[];
}

export const QuoteAndPaymentPanel: React.FC<QuoteAndPaymentPanelProps> = ({
  t,
  userId,
  userName,
  isGuest,
  onCreateOrder,
}) => {
  const [customerName, setCustomerName] = useState(userName || 'Guest Customer');

  const [originCityName, setOriginCityName] = useState('London');
  const [originAddress, setOriginAddress] = useState('London Central, UK');
  const [originCoords, setOriginCoords] = useState<LatLngPoint>({ lat: 51.5074, lng: -0.1278 });

  const [destinationCityName, setDestinationCityName] = useState('Manchester');
  const [destinationAddress, setDestinationAddress] = useState('Manchester, UK');
  const [destinationCoords, setDestinationCoords] = useState<LatLngPoint>({ lat: 53.4808, lng: -2.2426 });

  const [pickMode, setPickMode] = useState<'none' | 'origin' | 'destination'>('none');
  const [googleRouteMetrics, setGoogleRouteMetrics] = useState<RouteMetrics | null>(null);

  const [serviceTier, setServiceTier] = useState<ServiceTier>('assembly');
  const [weightKg, setWeightKg] = useState<number>(80);
  const [assemblyPackageId, setAssemblyPackageId] = useState<string>('flatpack');
  const [priority, setPriority] = useState<'standard' | 'next_day' | 'same_day'>('next_day');

  // Optional Card Hold modal (Estimate only — not a real charge)
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [cardNumber, setCardNumber] = useState('4539 8810 4920 7742');
  const [cardExpiry, setCardExpiry] = useState('09/29');
  const [cardCvc, setCardCvc] = useState('842');
  const [billingPostcode, setBillingPostcode] = useState('SW1A 1AA');
  const [isProcessing, setIsProcessing] = useState(false);
  const [confirmedCode, setConfirmedCode] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Optional AI Dispatch Tip
  const [advisory, setAdvisory] = useState<DispatchAdvisory | null>(null);
  const [loadingAdvisory, setLoadingAdvisory] = useState(false);
  const [advisoryError, setAdvisoryError] = useState<string | null>(null);

  const estimate = useMemo(() => {
    return calculateCostEstimate({
      originCoords,
      destinationCoords,
      overrideDistanceKm: googleRouteMetrics?.distanceKm ?? null,
      overrideDurationMinutes: googleRouteMetrics?.durationMinutes ?? null,
      serviceTier,
      weightKg,
      assemblyPackageId,
      priority,
    });
  }, [
    originCoords,
    destinationCoords,
    googleRouteMetrics,
    serviceTier,
    weightKg,
    assemblyPackageId,
    priority,
  ]);

  const selectedAssembly =
    ASSEMBLY_PACKAGES.find((p) => p.id === assemblyPackageId) || ASSEMBLY_PACKAGES[0];

  const handleMapClick = (coords: LatLngPoint) => {
    if (pickMode === 'origin') {
      setOriginCoords(coords);
      setOriginCityName(`UK Pin (${coords.lat.toFixed(2)}, ${coords.lng.toFixed(2)})`);
      setOriginAddress(`UK Pin (${coords.lat.toFixed(3)}, ${coords.lng.toFixed(3)})`);
      setGoogleRouteMetrics(null);
      setPickMode('none');
    } else if (pickMode === 'destination') {
      setDestinationCoords(coords);
      setDestinationCityName(`UK Pin (${coords.lat.toFixed(2)}, ${coords.lng.toFixed(2)})`);
      setDestinationAddress(`UK Pin (${coords.lat.toFixed(3)}, ${coords.lng.toFixed(3)})`);
      setGoogleRouteMetrics(null);
      setPickMode('none');
    }
  };

  const handleFetchAdvisory = async () => {
    setLoadingAdvisory(true);
    setAdvisoryError(null);
    try {
      const res = await fetch('/api/gemini/route-advice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          originCity: originCityName,
          destinationCity: destinationCityName,
          weightKg,
          assemblyPackage: selectedAssembly.label,
          serviceTier,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to get tip');
      setAdvisory(data);
    } catch (err) {
      setAdvisoryError(err instanceof Error ? err.message : 'Unable to load tip.');
    } finally {
      setLoadingAdvisory(false);
    }
  };

  const formatCard = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  };

  const submitQuoteRecord = async (holdRef: string) => {
    setIsProcessing(true);
    setFormError(null);
    try {
      const randomSix = String(Math.floor(100000 + Math.random() * 899999));
      const trackingCode = `YL-${randomSix}`;
      const assignedDriver = INITIAL_DRIVERS[Math.floor(Math.random() * INITIAL_DRIVERS.length)];
      const nowIso = new Date().toISOString();

      const newShipment: Shipment = {
        id: `ship-${randomSix}`,
        trackingCode,
        ownerId: userId || 'guest',
        customerName: customerName.trim() || 'Guest Customer',
        serviceTier,
        status: 'confirmed',
        originCity: originCityName,
        destinationCity: destinationCityName,
        originAddress: originAddress.trim() || originCityName,
        destinationAddress: destinationAddress.trim() || destinationCityName,
        originCoords,
        destinationCoords,
        distanceKm: estimate.distanceKm,
        weightKg,
        assemblyRequired: selectedAssembly.fee > 0,
        assemblyPackage: selectedAssembly.label,
        estimatedCostGbp: estimate.totalGbp,
        paymentStatus: 'pending',
        paymentRef: holdRef,
        quoteStatus: 'estimate_pending',
        driverId: assignedDriver.id,
        driverName: assignedDriver.name,
        progressPct: 8,
        etaMinutes: Math.round(estimate.estimatedHours * 60),
        notes: 'Price is an estimate only — waiting for Admin Boss confirmation.',
        createdAtIso: nowIso,
        updatedAtIso: nowIso,
      };

      await onCreateOrder(newShipment);
      setConfirmedCode(trackingCode);
      setCheckoutOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to send quote request.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAuthorizeHold = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = cardNumber.replace(/\s/g, '');
    if (digits.length < 16 || !/^\d{2}\/\d{2}$/.test(cardExpiry) || cardCvc.length < 3) {
      setFormError('Check card number, expiry, and CVC.');
      return;
    }
    const randomHold = String(Math.floor(100000 + Math.random() * 899999));
    await submitQuoteRecord(`EST-HOLD-${randomHold}`);
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-extrabold mb-2">
            <span>ESTIMATE ONLY · NOT A REAL CHARGE</span>
            {isGuest && <span>· GUEST QUOTE READY</span>}
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight gold-shimmer float-text">
            {t.quoteTitle}
          </h1>
          <p className="text-sm font-bold text-slate-800 dark:text-amber-100 float-text mt-1">
            {t.quoteSubtitle}
          </p>
        </div>
        <div className="text-right float-text">
          <div className="text-xs font-extrabold uppercase text-amber-700 dark:text-amber-300">
            Estimated Price
          </div>
          <div className="text-3xl font-extrabold font-mono text-amber-700 dark:text-amber-300">
            ~£{estimate.totalGbp.toFixed(2)}
          </div>
        </div>
      </div>

      {confirmedCode && (
        <div className="inline-flex flex-wrap items-center gap-3 px-5 py-2.5 rounded-full bg-emerald-600/95 text-white text-sm font-bold">
          <CheckCircle2 className="h-5 w-5" />
          <span>Quote Sent! Code: {confirmedCode} (Admin will confirm final price & send updates)</span>
          <button
            type="button"
            onClick={() => setConfirmedCode(null)}
            className="underline ms-2 cursor-pointer"
          >
            OK
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Guest-Friendly Controls */}
        <div className="lg:col-span-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <UkPlacePicker
              label={`1. ${t.originLabel}`}
              placeholder="Search UK address or postcode..."
              selectedLabel={originAddress}
              isPickingOnMap={pickMode === 'origin'}
              onTogglePickOnMap={() =>
                setPickMode((m) => (m === 'origin' ? 'none' : 'origin'))
              }
              onSelectLocation={({ address, cityName, coords }) => {
                setOriginAddress(address);
                setOriginCityName(cityName);
                setOriginCoords(coords);
                setGoogleRouteMetrics(null);
              }}
            />

            <UkPlacePicker
              label={`2. ${t.destinationLabel}`}
              placeholder="Search UK destination..."
              selectedLabel={destinationAddress}
              isPickingOnMap={pickMode === 'destination'}
              onTogglePickOnMap={() =>
                setPickMode((m) => (m === 'destination' ? 'none' : 'destination'))
              }
              onSelectLocation={({ address, cityName, coords }) => {
                setDestinationAddress(address);
                setDestinationCityName(cityName);
                setDestinationCoords(coords);
                setGoogleRouteMetrics(null);
              }}
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-bold text-slate-950 dark:text-amber-300 float-text">
              3. {t.serviceTierLabel}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'express', label: t.tierExpress },
                  { id: 'freight', label: t.tierFreight },
                  { id: 'assembly', label: t.tierAssembly },
                ] as const
              ).map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => setServiceTier(tier.id)}
                  className={`px-3 py-2.5 rounded-full text-sm font-bold transition-all cursor-pointer truncate ${
                    serviceTier === tier.id
                      ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 shadow-md'
                      : 'border border-amber-400/60 bg-white/85 dark:bg-[#0B2354]/80 text-slate-950 dark:text-white hover:border-amber-400'
                  }`}
                >
                  {tier.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <label className="block text-sm font-bold text-slate-950 dark:text-amber-300 float-text mb-1.5">
                4. Your Name (Guest OK)
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full rounded-full border border-amber-400/70 bg-white/90 dark:bg-[#0B2354]/85 px-4 py-2.5 text-sm font-semibold text-slate-950 dark:text-white"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-sm font-bold text-slate-950 dark:text-amber-300 float-text mb-2">
                <span>5. {t.weightLabel}</span>
                <span className="font-mono text-amber-700 dark:text-amber-300">{weightKg} kg</span>
              </div>
              <input
                type="range"
                min={5}
                max={1200}
                step={5}
                value={weightKg}
                onChange={(e) => setWeightKg(Number(e.target.value))}
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-slate-950 dark:text-amber-300 float-text mb-1.5">
                6. {t.assemblyOptionLabel}
              </label>
              <select
                value={assemblyPackageId}
                onChange={(e) => setAssemblyPackageId(e.target.value)}
                className="w-full rounded-full border border-amber-400/70 bg-white/90 dark:bg-[#0B2354]/85 px-4 py-2.5 text-sm font-semibold text-slate-950 dark:text-white"
              >
                {ASSEMBLY_PACKAGES.map((pkg) => (
                  <option
                    key={pkg.id}
                    value={pkg.id}
                    className="bg-white dark:bg-[#0B2354] text-slate-950 dark:text-white"
                  >
                    {pkg.label} {pkg.fee > 0 ? `(~+£${pkg.fee})` : '(Included)'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-950 dark:text-amber-300 float-text mb-1.5">
                7. {t.urgencyLabel}
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'standard', label: 'Normal' },
                    { id: 'next_day', label: 'Next Day' },
                    { id: 'same_day', label: 'Same Day' },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPriority(p.id)}
                    className={`px-2 py-2.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                      priority === p.id
                        ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950'
                        : 'border border-amber-400/60 bg-white/85 dark:bg-[#0B2354]/80 text-slate-950 dark:text-white'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Guide Estimate Breakdown + Free Quote Request */}
          <div className="border-t border-amber-400/35 pt-4 space-y-3 float-text">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1 text-xs font-bold text-slate-800 dark:text-slate-100">
              <span>Est. Base: ~£{estimate.baseRate.toFixed(0)}</span>
              <span>Est. Road ({estimate.distanceKm} km): ~£{estimate.distanceCharge.toFixed(0)}</span>
              <span>Est. Weight: ~£{estimate.weightCharge.toFixed(0)}</span>
              <span>Est. Assembly: ~£{estimate.assemblyFee.toFixed(0)}</span>
              <span>Est. Speed: ~£{estimate.priorityFee.toFixed(0)}</span>
              <span>Est. Cover: ~£{estimate.insuranceFee.toFixed(2)}</span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <div>
                <div className="text-xs font-bold text-amber-700 dark:text-amber-300">
                  {t.totalEstimateLabel} (~{estimate.estimatedHours} hrs)
                </div>
                <div className="text-3xl font-extrabold font-mono text-amber-700 dark:text-amber-300">
                  ~£{estimate.totalGbp.toFixed(2)}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleFetchAdvisory}
                  disabled={loadingAdvisory}
                  className="inline-flex items-center gap-1.5 px-3.5 py-3 rounded-full border border-amber-400/60 bg-white/85 dark:bg-[#0B2354]/80 text-xs font-bold text-amber-800 dark:text-amber-300 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{loadingAdvisory ? 'Checking...' : 'AI Van Tip'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void submitQuoteRecord('ESTIMATE-ONLY')}
                  disabled={isProcessing}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 px-6 py-3.5 text-sm font-extrabold text-slate-950 transition-colors cursor-pointer shadow-xl disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  <span>{isProcessing ? 'Sending...' : t.proceedToPayment}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCheckoutOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-full border border-amber-400/70 bg-white/85 dark:bg-[#0B2354]/80 text-xs font-bold text-slate-950 dark:text-white cursor-pointer"
                >
                  <CreditCard className="h-3.5 w-3.5 text-amber-500" />
                  <span>Card Hold</span>
                </button>
              </div>
            </div>

            {advisoryError && <div className="text-xs font-bold text-rose-500">{advisoryError}</div>}
            {advisory && (
              <div className="rounded-xl border border-amber-400/55 bg-white/90 dark:bg-[#0B2354]/90 p-3 text-xs space-y-1 text-slate-900 dark:text-white">
                <div className="font-bold text-amber-700 dark:text-amber-300">
                  Best Van: {advisory.recommendedVehicle}
                </div>
                <p>{advisory.corridorNote}</p>
              </div>
            )}
          </div>
        </div>

        {/* Right: All-UK Google Map + Quick Cities */}
        <div className="lg:col-span-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold text-amber-800 dark:text-amber-300 float-text">
              {pickMode === 'origin'
                ? 'Tap anywhere in UK for Pick Up'
                : pickMode === 'destination'
                ? 'Tap anywhere in UK for Drop Off'
                : 'Quick UK Hubs (or Tap Map)'}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {CITY_HUBS.slice(0, 8).map((hub) => (
                <button
                  key={hub.id}
                  type="button"
                  onClick={() => {
                    if (pickMode === 'origin') {
                      setOriginCoords({ lat: hub.lat, lng: hub.lng });
                      setOriginCityName(hub.name);
                      setOriginAddress(`${hub.name}, UK`);
                      setPickMode('none');
                    } else {
                      setDestinationCoords({ lat: hub.lat, lng: hub.lng });
                      setDestinationCityName(hub.name);
                      setDestinationAddress(`${hub.name}, UK`);
                      setPickMode('none');
                    }
                    setGoogleRouteMetrics(null);
                  }}
                  className="px-2.5 py-1 rounded-full border border-amber-400/60 bg-white/85 dark:bg-[#0B2354]/80 text-xs font-bold text-slate-950 dark:text-amber-200 hover:bg-amber-400/20 cursor-pointer"
                >
                  {hub.name.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          <UkRouteMap
            origin={originCoords}
            destination={destinationCoords}
            originLabel={originCityName.split(' ')[0]}
            destinationLabel={destinationCityName.split(' ')[0]}
            onMapClick={handleMapClick}
            onRouteCalculated={setGoogleRouteMetrics}
            heightClass="h-[340px] sm:h-[400px]"
          />
        </div>
      </div>

      {/* Estimate Card Hold Modal (No Real Charge) */}
      {checkoutOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="payment-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-amber-400/65 bg-white dark:bg-[#09204E] p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-500">
                  <Lock className="h-3.5 w-3.5" />
                  <span>Estimate Hold Only · £0 Charged Today</span>
                </div>
                <h3 id="payment-modal-title" className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
                  {t.paymentTitle}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">{t.paymentSubtitle}</p>
              </div>
              <div className="text-right font-mono">
                <div className="text-xs font-bold text-amber-600 dark:text-amber-400">ESTIMATE</div>
                <div className="text-2xl font-extrabold text-amber-500">
                  ~£{estimate.totalGbp.toFixed(2)}
                </div>
              </div>
            </div>

            <form onSubmit={handleAuthorizeHold} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-800 dark:text-slate-200 mb-1">
                  Card Number (Hold Only)
                </label>
                <input
                  type="text"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(formatCard(e.target.value))}
                  maxLength={19}
                  required
                  className="w-full rounded-lg border border-amber-400/40 bg-slate-50 dark:bg-[#0D2B66] px-3 py-2.5 text-base font-mono text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                    Expiry
                  </label>
                  <input
                    type="text"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    placeholder="MM/YY"
                    maxLength={5}
                    required
                    className="w-full rounded-lg border border-amber-400/40 bg-slate-50 dark:bg-[#0D2B66] px-3 py-2.5 text-sm font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                    CVC
                  </label>
                  <input
                    type="text"
                    value={cardCvc}
                    onChange={(e) => setCardCvc(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    maxLength={4}
                    required
                    className="w-full rounded-lg border border-amber-400/40 bg-slate-50 dark:bg-[#0D2B66] px-3 py-2.5 text-sm font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                    Postcode
                  </label>
                  <input
                    type="text"
                    value={billingPostcode}
                    onChange={(e) => setBillingPostcode(e.target.value.toUpperCase())}
                    maxLength={12}
                    required
                    className="w-full rounded-lg border border-amber-400/40 bg-slate-50 dark:bg-[#0D2B66] px-3 py-2.5 text-sm font-mono text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {formError && <p className="text-xs text-rose-500 font-bold">{formError}</p>}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCheckoutOpen(false)}
                  className="px-4 py-2.5 rounded-full border border-slate-300 dark:border-slate-700 text-sm font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="px-6 py-2.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 text-sm font-extrabold cursor-pointer disabled:opacity-50"
                >
                  {isProcessing ? 'Sending...' : t.payNowButton}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
