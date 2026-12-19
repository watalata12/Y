import type {
  AdScene,
  CityHub,
  CostEstimateBreakdown,
  DriverUnit,
  LatLngPoint,
  PushNotification,
  ServiceTier,
  Shipment,
} from '../types/logistics';

export const BRAND_LOGO_URL = '/assets/aistudio/grok_1794268724502_bcbceb62.jpg';

// Full UK Hub Coverage (London, Midlands, North, Scotland, Wales, South West, Northern Ireland)
export const CITY_HUBS: CityHub[] = [
  { id: 'lon', name: 'London Central & Heathrow', country: 'UK', lat: 51.5074, lng: -0.1278, hubCode: 'LDN' },
  { id: 'bhx', name: 'Birmingham Midlands Hub', country: 'UK', lat: 52.4862, lng: -1.8904, hubCode: 'BHX' },
  { id: 'man', name: 'Manchester Greater Hub', country: 'UK', lat: 53.4808, lng: -2.2426, hubCode: 'MAN' },
  { id: 'lds', name: 'Leeds Yorkshire Depot', country: 'UK', lat: 53.8008, lng: -1.5491, hubCode: 'LDS' },
  { id: 'liv', name: 'Liverpool Merseyside Port', country: 'UK', lat: 53.4084, lng: -2.9916, hubCode: 'LIV' },
  { id: 'brs', name: 'Bristol South West Hub', country: 'UK', lat: 51.4545, lng: -2.5879, hubCode: 'BRS' },
  { id: 'cdf', name: 'Cardiff Wales Gateway', country: 'UK', lat: 51.4816, lng: -3.1791, hubCode: 'CDF' },
  { id: 'ncl', name: 'Newcastle North East', country: 'UK', lat: 54.9783, lng: -1.6178, hubCode: 'NCL' },
  { id: 'edi', name: 'Edinburgh Scotland East', country: 'UK', lat: 55.9533, lng: -3.1883, hubCode: 'EDI' },
  { id: 'gla', name: 'Glasgow Scotland West', country: 'UK', lat: 55.8642, lng: -4.2518, hubCode: 'GLA' },
  { id: 'shf', name: 'Sheffield South Yorkshire', country: 'UK', lat: 53.3811, lng: -1.4701, hubCode: 'SHF' },
  { id: 'not', name: 'Nottingham East Midlands', country: 'UK', lat: 52.9548, lng: -1.1581, hubCode: 'NOT' },
  { id: 'sou', name: 'Southampton South Coast', country: 'UK', lat: 50.9097, lng: -1.4044, hubCode: 'SOU' },
  { id: 'bfs', name: 'Belfast Northern Ireland', country: 'UK', lat: 54.5973, lng: -5.9301, hubCode: 'BFS' },
];

export const ASSEMBLY_PACKAGES = [
  { id: 'none', label: 'Standard Curbside Delivery Only', fee: 0 },
  { id: 'flatpack', label: 'Residential Furniture & Flat-Pack Assembly', fee: 65 },
  { id: 'appliance', label: 'Heavy Appliance Placement & Calibration', fee: 95 },
  { id: 'commercial', label: 'Commercial Office Fit-Out & Multi-Unit Setup', fee: 185 },
];

export function haversineKm(a: LatLngPoint, b: LatLngPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const raw = 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return Math.max(8, Math.round(raw * 1.18)); // road factor estimate
}

export function calculateCostEstimate(params: {
  originCoords: LatLngPoint;
  destinationCoords: LatLngPoint;
  overrideDistanceKm?: number | null;
  overrideDurationMinutes?: number | null;
  serviceTier: ServiceTier;
  weightKg: number;
  assemblyPackageId: string;
  priority: 'standard' | 'next_day' | 'same_day';
}): CostEstimateBreakdown {
  const distanceKm =
    params.overrideDistanceKm && params.overrideDistanceKm > 0
      ? Math.round(params.overrideDistanceKm)
      : haversineKm(params.originCoords, params.destinationCoords);

  const tierMultiplier = params.serviceTier === 'express' ? 1.25 : params.serviceTier === 'freight' ? 1.45 : 1.15;
  const baseRate = params.serviceTier === 'freight' ? 48 : params.serviceTier === 'assembly' ? 35 : 22;
  const distanceCharge = Math.round(distanceKm * 0.28 * tierMultiplier * 100) / 100;
  const weightCharge = Math.round(Math.max(1, params.weightKg) * 0.85 * 100) / 100;
  const assemblyPkg = ASSEMBLY_PACKAGES.find((p) => p.id === params.assemblyPackageId) || ASSEMBLY_PACKAGES[0];
  const assemblyFee = assemblyPkg.fee;
  const priorityFee = params.priority === 'same_day' ? 55 : params.priority === 'next_day' ? 24 : 0;
  const subtotal = baseRate + distanceCharge + weightCharge + assemblyFee + priorityFee;
  const insuranceFee = Math.round(subtotal * 0.04 * 100) / 100;
  const totalGbp = Math.round((subtotal + insuranceFee) * 100) / 100;

  const baseHours =
    params.overrideDurationMinutes && params.overrideDurationMinutes > 0
      ? params.overrideDurationMinutes / 60
      : distanceKm / (params.priority === 'same_day' ? 85 : 68);
  const estimatedHours = Math.max(1, Math.round((baseHours + (assemblyFee > 0 ? 1.5 : 0.3)) * 10) / 10);

  return {
    distanceKm,
    baseRate,
    distanceCharge,
    weightCharge,
    assemblyFee,
    priorityFee,
    insuranceFee,
    totalGbp,
    estimatedHours,
  };
}

export const INITIAL_DRIVERS: DriverUnit[] = [
  {
    id: 'drv-tariq',
    name: 'Tariq Al-Mansoor',
    vehicle: 'Mercedes-Benz Sprinter XL (Tail-Lift)',
    plateNumber: 'YL26 GLD',
    status: 'en_route',
    lat: 52.4862,
    lng: -1.8904,
    currentCity: 'Birmingham M6 Corridor',
    activeTrackingCode: 'YL-849201',
    rating: 4.97,
    completedDeliveries: 418,
    phone: '07518363221',
  },
  {
    id: 'drv-marcus',
    name: 'Marcus Bennett',
    vehicle: 'Iveco Daily Luton Box + Assembly Kit',
    plateNumber: 'YL26 EXP',
    status: 'assembling',
    lat: 53.4808,
    lng: -2.2426,
    currentCity: 'Manchester Deansgate',
    activeTrackingCode: 'YL-773104',
    rating: 4.94,
    completedDeliveries: 362,
    phone: '07518363221',
  },
  {
    id: 'drv-elena',
    name: 'Elena Vance',
    vehicle: 'Ford E-Transit High Roof EV',
    plateNumber: 'YL26 EVX',
    status: 'active',
    lat: 51.47,
    lng: -0.4543,
    currentCity: 'London Heathrow Gate 4',
    activeTrackingCode: 'YL-612095',
    rating: 4.99,
    completedDeliveries: 511,
    phone: '07518363221',
  },
  {
    id: 'drv-kofi',
    name: 'Kofi Mensah',
    vehicle: 'DAF LF 18T Curtain-Side Freight',
    plateNumber: 'YL26 FRT',
    status: 'standby',
    lat: 53.8008,
    lng: -1.5491,
    currentCity: 'Leeds Distribution Park',
    activeTrackingCode: 'YL-508412',
    rating: 4.92,
    completedDeliveries: 289,
    phone: '07518363221',
  },
];

export const INITIAL_SHIPMENTS: Shipment[] = [
  {
    id: 'ship-849201',
    trackingCode: 'YL-849201',
    ownerId: 'demo-showcase',
    customerName: 'Kensington Design Studio',
    serviceTier: 'assembly',
    status: 'in_transit',
    originCity: 'London Central & Heathrow',
    destinationCity: 'Manchester Greater Hub',
    originAddress: 'Unit 14, Skyway Cargo Park, London TW6 2GA',
    destinationAddress: '280 Deansgate, Manchester M3 4BG',
    originCoords: { lat: 51.5074, lng: -0.1278 },
    destinationCoords: { lat: 53.4808, lng: -2.2426 },
    distanceKm: 325,
    weightKg: 145,
    assemblyRequired: true,
    assemblyPackage: 'Commercial Office Fit-Out & Multi-Unit Setup',
    estimatedCostGbp: 344.2,
    paymentStatus: 'paid',
    paymentRef: 'PAY-994182',
    driverId: 'drv-tariq',
    driverName: 'Tariq Al-Mansoor',
    progressPct: 64,
    etaMinutes: 98,
    notes: 'Includes 6-desk executive boardroom table assembly on Floor 4.',
    createdAtIso: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
    updatedAtIso: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
  },
  {
    id: 'ship-773104',
    trackingCode: 'YL-773104',
    ownerId: 'demo-showcase',
    customerName: 'Harbour Residence Ltd',
    serviceTier: 'assembly',
    status: 'out_for_delivery',
    originCity: 'Birmingham Midlands Hub',
    destinationCity: 'Manchester Greater Hub',
    originAddress: 'Hub 2, Aston Cross Business Village, Birmingham B6 5RQ',
    destinationAddress: '19 Quay Street, Spinningfields, Manchester M3 3HN',
    originCoords: { lat: 52.4862, lng: -1.8904 },
    destinationCoords: { lat: 53.4808, lng: -2.2426 },
    distanceKm: 138,
    weightKg: 82,
    assemblyRequired: true,
    assemblyPackage: 'Residential Furniture & Flat-Pack Assembly',
    estimatedCostGbp: 186.5,
    paymentStatus: 'paid',
    paymentRef: 'PAY-881209',
    driverId: 'drv-marcus',
    driverName: 'Marcus Bennett',
    progressPct: 88,
    etaMinutes: 18,
    notes: 'White-glove two-person crew assigned for wardrobe installation.',
    createdAtIso: new Date(Date.now() - 7 * 3600 * 1000).toISOString(),
    updatedAtIso: new Date(Date.now() - 4 * 60 * 1000).toISOString(),
  },
  {
    id: 'ship-612095',
    trackingCode: 'YL-612095',
    ownerId: 'demo-showcase',
    customerName: 'Apex Medical Systems UK',
    serviceTier: 'express',
    status: 'picked_up',
    originCity: 'London Central & Heathrow',
    destinationCity: 'Bristol South West Hub',
    originAddress: 'Terminal 5 Cargo Annex, London TW6 3XA',
    destinationAddress: '14 Temple Quay, Bristol BS1 6EB',
    originCoords: { lat: 51.47, lng: -0.4543 },
    destinationCoords: { lat: 51.4545, lng: -2.5879 },
    distanceKm: 174,
    weightKg: 38,
    assemblyRequired: false,
    assemblyPackage: 'Standard Curbside Delivery Only',
    estimatedCostGbp: 164.8,
    paymentStatus: 'paid',
    paymentRef: 'PAY-774510',
    driverId: 'drv-elena',
    driverName: 'Elena Vance',
    progressPct: 32,
    etaMinutes: 115,
    notes: 'Priority clinical diagnostic hardware crate.',
    createdAtIso: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    updatedAtIso: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
  },
  {
    id: 'ship-508412',
    trackingCode: 'YL-508412',
    ownerId: 'demo-showcase',
    customerName: 'Northern Hospitality Group',
    serviceTier: 'freight',
    status: 'delivered',
    originCity: 'Leeds Yorkshire Depot',
    destinationCity: 'Edinburgh Scotland East',
    originAddress: 'Plot 7, Wakefield Europort, Leeds WF6 2UA',
    destinationAddress: '44 Princes Street, Edinburgh EH2 2BY',
    originCoords: { lat: 53.8008, lng: -1.5491 },
    destinationCoords: { lat: 55.9533, lng: -3.1883 },
    distanceKm: 328,
    weightKg: 620,
    assemblyRequired: true,
    assemblyPackage: 'Heavy Appliance Placement & Calibration',
    estimatedCostGbp: 812.4,
    paymentStatus: 'paid',
    paymentRef: 'PAY-662041',
    driverId: 'drv-kofi',
    driverName: 'Kofi Mensah',
    progressPct: 100,
    etaMinutes: 0,
    notes: 'Delivered, installed, and signed off by site operations lead.',
    createdAtIso: new Date(Date.now() - 26 * 3600 * 1000).toISOString(),
    updatedAtIso: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
  },
];

export const INITIAL_NOTIFICATIONS: PushNotification[] = [
  {
    id: 'notif-1',
    ownerId: 'demo-showcase',
    shipmentId: 'ship-773104',
    trackingCode: 'YL-773104',
    title: 'Driver Arriving in 18 mins',
    message: 'Marcus Bennett is approaching Spinningfields with your assembly crew.',
    channel: 'driver',
    read: false,
    createdAtIso: new Date(Date.now() - 4 * 60 * 1000).toISOString(),
  },
  {
    id: 'notif-2',
    ownerId: 'demo-showcase',
    shipmentId: 'ship-849201',
    trackingCode: 'YL-849201',
    title: 'M6 Corridor Checkpoint Cleared',
    message: 'Cargo passed Birmingham M6 junction on schedule at 64% route progress.',
    channel: 'order',
    read: false,
    createdAtIso: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
  },
  {
    id: 'notif-3',
    ownerId: 'demo-showcase',
    shipmentId: 'ship-508412',
    trackingCode: 'YL-508412',
    title: 'Delivery & Assembly Completed',
    message: 'Heavy appliance calibration verified and signed off in Edinburgh.',
    channel: 'payment',
    read: true,
    createdAtIso: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
  },
];

export const DEFAULT_AD_SCENES: AdScene[] = [
  {
    headline: 'YAHYA LOGISTICS LTD',
    subtitle: 'All-UK coverage. Precision ground control.',
    voiceover: 'Across every city and postcode in the UK, Yahya Logistics sets the gold standard in modern transport.',
  },
  {
    headline: 'TRACK EVERY MILE LIVE',
    subtitle: 'Real-time Google Maps routing & instant alerts.',
    voiceover: 'Watch your cargo move live across UK corridors with automated push alerts and guaranteed arrival windows.',
  },
  {
    headline: 'DELIVERY & ASSEMBLY EXPERTS',
    subtitle: 'Delivered to your room. Built by specialists.',
    voiceover: 'More than couriers—our vetted assembly teams install furniture and equipment on site.',
  },
  {
    headline: 'INSTANT QUOTES & CHECKOUT',
    subtitle: 'Pick any UK address. Zero hidden fees.',
    voiceover: 'Enter any UK postcode, calculate exact rates in seconds, and dispatch a dedicated vehicle immediately.',
  },
  {
    headline: 'YOU NAME IT, WE DELIVER IT.',
    subtitle: 'Call 07518363221 · Book Online 24/7',
    voiceover: 'Yahya Logistics Ltd. Call 07518363221 today. You name it, we deliver it.',
  },
];
