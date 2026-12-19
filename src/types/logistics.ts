export type Language = 'en' | 'ar' | 'fr' | 'es';

export type AppSection = 'overview' | 'tracking' | 'quote' | 'drivers' | 'admin' | 'advert';

export type ServiceTier = 'express' | 'freight' | 'assembly';

export type ShipmentStatus =
  | 'confirmed'
  | 'picked_up'
  | 'in_transit'
  | 'out_for_delivery'
  | 'delivered';

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface CityHub {
  id: string;
  name: string;
  country: string;
  lat: number;
  lng: number;
  hubCode: string;
}

export interface Shipment {
  id: string;
  trackingCode: string;
  ownerId: string;
  customerName: string;
  serviceTier: ServiceTier;
  status: ShipmentStatus;
  originCity: string;
  destinationCity: string;
  originAddress: string;
  destinationAddress: string;
  originCoords?: LatLngPoint;
  destinationCoords?: LatLngPoint;
  distanceKm: number;
  weightKg: number;
  assemblyRequired: boolean;
  assemblyPackage: string;
  estimatedCostGbp: number;
  paymentStatus: 'paid' | 'pending';
  paymentRef: string;
  quoteStatus?: 'estimate_pending' | 'approved' | 'confirmed';
  driverId: string;
  driverName: string;
  progressPct: number;
  etaMinutes: number;
  notes: string;
  createdAtIso: string;
  updatedAtIso: string;
  isCloudSynced?: boolean;
}

export interface DriverUnit {
  id: string;
  name: string;
  vehicle: string;
  plateNumber: string;
  status: 'active' | 'en_route' | 'assembling' | 'standby';
  lat: number;
  lng: number;
  currentCity: string;
  activeTrackingCode: string;
  rating: number;
  completedDeliveries: number;
  phone: string;
}

export interface PushNotification {
  id: string;
  ownerId: string;
  shipmentId: string;
  trackingCode: string;
  title: string;
  message: string;
  channel: 'order' | 'driver' | 'payment' | 'system';
  read: boolean;
  createdAtIso: string;
}

export interface CostEstimateBreakdown {
  distanceKm: number;
  baseRate: number;
  distanceCharge: number;
  weightCharge: number;
  assemblyFee: number;
  priorityFee: number;
  insuranceFee: number;
  totalGbp: number;
  estimatedHours: number;
}

export interface AdScene {
  headline: string;
  subtitle: string;
  voiceover: string;
}
