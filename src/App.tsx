import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  Bell,
  Calculator,
  Globe,
  LogIn,
  LogOut,
  MapPin,
  Moon,
  Phone,
  Sun,
  Truck,
} from 'lucide-react';
import { DriverFleetPanel } from './components/DriverFleetPanel';
import { LiveTrackingPanel } from './components/LiveTrackingPanel';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { QuoteAndPaymentPanel } from './components/QuoteAndPaymentPanel';
import { TRANSLATIONS } from './data/i18n';
import {
  BRAND_LOGO_URL,
  INITIAL_DRIVERS,
  INITIAL_NOTIFICATIONS,
  INITIAL_SHIPMENTS,
} from './data/mockLogistics';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './lib/firebase';
import type {
  DriverUnit,
  Language,
  PushNotification,
  Shipment,
  ShipmentStatus,
} from './types/logistics';

type AppTab = 'tracking' | 'quote' | 'fleet';

const STATUS_SEQUENCE: ShipmentStatus[] = [
  'confirmed',
  'picked_up',
  'in_transit',
  'out_for_delivery',
  'delivered',
];

const ADMIN_EMAIL = 'mohammedjabbar78699@gmail.com';
const LOCAL_QUOTES_KEY = 'yahya_guest_quotes_v1';
const LOCAL_UPDATES_KEY = 'yahya_live_updates_v1';
const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

function loadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('tracking');
  const [language, setLanguage] = useState<Language>('en');
  const [darkMode, setDarkMode] = useState<boolean>(true);
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  const [localShipments, setLocalShipments] = useState<Shipment[]>(() =>
    loadLocal<Shipment[]>(LOCAL_QUOTES_KEY, INITIAL_SHIPMENTS)
  );
  const [serverQuotes, setServerQuotes] = useState<Shipment[]>([]);
  const [cloudShipments, setCloudShipments] = useState<Shipment[]>([]);
  const [drivers, setDrivers] = useState<DriverUnit[]>(INITIAL_DRIVERS);
  const [localNotifications, setLocalNotifications] = useState<PushNotification[]>(() =>
    loadLocal<PushNotification[]>(LOCAL_UPDATES_KEY, INITIAL_NOTIFICATIONS)
  );
  const [serverUpdates, setServerUpdates] = useState<PushNotification[]>([]);
  const [cloudNotifications, setCloudNotifications] = useState<PushNotification[]>([]);

  const [selectedTrackingCode, setSelectedTrackingCode] = useState<string>('YL-849201');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [toastAlert, setToastAlert] = useState<{ title: string; message: string } | null>(null);
  const [logoLoadError, setLogoLoadError] = useState(false);

  const [pushPermission, setPushPermission] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  const t = TRANSLATIONS[language];
  const isAdmin = Boolean(
    user?.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(LOCAL_QUOTES_KEY, JSON.stringify(localShipments));
    } catch {
      // ignore storage quota
    }
  }, [localShipments]);

  useEffect(() => {
    try {
      window.localStorage.setItem(LOCAL_UPDATES_KEY, JSON.stringify(localNotifications));
    } catch {
      // ignore storage quota
    }
  }, [localNotifications]);

  // Poll guest quotes & live updates from server so Admin Boss sees new guest quotes automatically
  const fetchServerQuotesAndUpdates = useCallback(async () => {
    try {
      const res = await fetch('/api/quotes');
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.quotes)) setServerQuotes(data.quotes);
      if (Array.isArray(data.updates)) setServerUpdates(data.updates);
    } catch {
      // offline fallback handled by localStorage
    }
  }, []);

  useEffect(() => {
    void fetchServerQuotesAndUpdates();
    const timer = window.setInterval(() => {
      void fetchServerQuotesAndUpdates();
    }, 15000);
    return () => window.clearInterval(timer);
  }, [fetchServerQuotesAndUpdates]);

  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.dir = t.dir;
    document.documentElement.lang = language;
  }, [t.dir, language]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (nextUser) {
        try {
          const userRef = doc(db, 'users', nextUser.uid);
          const snap = await getDoc(userRef);
          if (!snap.exists()) {
            await setDoc(userRef, {
              uid: nextUser.uid,
              displayName: (nextUser.displayName || 'Yahya Client').slice(0, 100),
              role: 'customer',
              preferredLang: language,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${nextUser.uid}`);
        }
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady || !user) {
      setCloudShipments([]);
      setCloudNotifications([]);
      return;
    }

    const shipmentsPath = 'shipments';
    const isBoss = user.email?.toLowerCase() === ADMIN_EMAIL && user.emailVerified;
    const shipmentsQuery = isBoss
      ? query(collection(db, shipmentsPath), limit(50))
      : query(collection(db, shipmentsPath), where('ownerId', '==', user.uid), limit(50));

    const unsubShipments = onSnapshot(
      shipmentsQuery,
      (snapshot) => {
        const docs: Shipment[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            trackingCode: String(data.trackingCode || 'YL-000000'),
            ownerId: String(data.ownerId || user.uid),
            customerName: String(data.customerName || 'Client'),
            serviceTier: data.serviceTier || 'express',
            status: data.status || 'confirmed',
            originCity: String(data.originCity || ''),
            destinationCity: String(data.destinationCity || ''),
            originAddress: String(data.originAddress || ''),
            destinationAddress: String(data.destinationAddress || ''),
            distanceKm: Number(data.distanceKm || 0),
            weightKg: Number(data.weightKg || 1),
            assemblyRequired: Boolean(data.assemblyRequired),
            assemblyPackage: String(data.assemblyPackage || ''),
            estimatedCostGbp: Number(data.estimatedCostGbp || 0),
            paymentStatus: data.paymentStatus || 'pending',
            paymentRef: String(data.paymentRef || ''),
            driverId: String(data.driverId || 'drv-tariq'),
            driverName: String(data.driverName || 'Tariq Al-Mansoor'),
            progressPct: Number(data.progressPct || 0),
            etaMinutes: Number(data.etaMinutes || 0),
            notes: String(data.notes || ''),
            createdAtIso: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
            updatedAtIso: data.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
            isCloudSynced: true,
          };
        });
        setCloudShipments(docs);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, shipmentsPath);
      }
    );

    const notifPath = 'notifications';
    const notifQuery = isBoss
      ? query(collection(db, notifPath), limit(50))
      : query(collection(db, notifPath), where('ownerId', '==', user.uid), limit(50));

    const unsubNotifs = onSnapshot(
      notifQuery,
      (snapshot) => {
        const docs: PushNotification[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId || user.uid),
            shipmentId: String(data.shipmentId || ''),
            trackingCode: String(data.trackingCode || 'YL-000000'),
            title: String(data.title || 'Update'),
            message: String(data.message || ''),
            channel: data.channel || 'order',
            read: Boolean(data.read),
            createdAtIso: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
          };
        });
        setCloudNotifications(docs);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, notifPath);
      }
    );

    return () => {
      unsubShipments();
      unsubNotifs();
    };
  }, [authReady, user]);

  const shipments = useMemo(() => {
    const map = new Map<string, Shipment>();
    localShipments.forEach((s) => map.set(s.id, s));
    serverQuotes.forEach((s) => map.set(s.id, s));
    cloudShipments.forEach((s) => map.set(s.id, s));
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAtIso).getTime() - new Date(a.createdAtIso).getTime()
    );
  }, [cloudShipments, serverQuotes, localShipments]);

  const notifications = useMemo(() => {
    const map = new Map<string, PushNotification>();
    localNotifications.forEach((n) => map.set(n.id, n));
    serverUpdates.forEach((n) => map.set(n.id, n));
    cloudNotifications.forEach((n) => map.set(n.id, n));
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAtIso).getTime() - new Date(a.createdAtIso).getTime()
    );
  }, [cloudNotifications, serverUpdates, localNotifications]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const firePushToast = useCallback((title: string, message: string) => {
    setToastAlert({ title, message });
    window.setTimeout(() => {
      setToastAlert((prev) => (prev?.title === title ? null : prev));
    }, 5000);
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      try {
        new Notification(`Yahya Logistics · ${title}`, { body: message });
      } catch {
        // ignore sandbox limits
      }
    }
  }, []);

  const handleEnablePush = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const perm = await Notification.requestPermission();
    setPushPermission(perm);
    if (perm === 'granted') {
      firePushToast('Alerts On', 'You will get live updates for quotes and parcels.');
    }
  };

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in cancelled.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleSendUpdate = useCallback(
    async (trackingCode: string, title: string, message: string) => {
      const notifId = `upd-${Date.now()}`;
      const matchedCloud = cloudShipments.find(
        (s) => s.trackingCode.toUpperCase() === trackingCode.toUpperCase()
      );
      const upd: PushNotification = {
        id: notifId,
        ownerId: matchedCloud?.ownerId || user?.uid || 'all',
        shipmentId: matchedCloud?.id || '',
        trackingCode,
        title: title.slice(0, 120),
        message: message.slice(0, 280),
        channel: 'system',
        read: false,
        createdAtIso: new Date().toISOString(),
      };
      setLocalNotifications((prev) => [upd, ...prev]);
      try {
        await fetch('/api/updates', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(upd),
        });
        void fetchServerQuotesAndUpdates();
      } catch {
        // ignore network hiccup
      }

      if (matchedCloud && isAdmin && user?.emailVerified) {
        try {
          await setDoc(doc(db, 'notifications', notifId), {
            ownerId: matchedCloud.ownerId,
            shipmentId: matchedCloud.id,
            trackingCode: matchedCloud.trackingCode,
            title: upd.title,
            message: upd.message,
            channel: 'system',
            read: false,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `notifications/${notifId}`);
        }
      }

      firePushToast(upd.title, upd.message);
    },
    [cloudShipments, isAdmin, user, fetchServerQuotesAndUpdates, firePushToast]
  );

  const handleCreateOrder = async (newShipment: Shipment) => {
    const notifId = `notif-${Date.now()}`;
    const newNotif: PushNotification = {
      id: notifId,
      ownerId: user?.uid || 'guest',
      shipmentId: newShipment.id,
      trackingCode: newShipment.trackingCode,
      title: `Guest Estimate · ${newShipment.trackingCode}`,
      message: `${newShipment.customerName} got an estimate (~£${newShipment.estimatedCostGbp.toFixed(2)}) for ${newShipment.originCity} to ${newShipment.destinationCity}.`,
      channel: 'order',
      read: false,
      createdAtIso: new Date().toISOString(),
    };

    // Always persist guest quote to server + localStorage so Admin Boss & Guest see it
    setLocalShipments((prev) => [newShipment, ...prev]);
    setLocalNotifications((prev) => [newNotif, ...prev]);
    try {
      await fetch('/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newShipment),
      });
      void fetchServerQuotesAndUpdates();
    } catch {
      // localStorage fallback active
    }

    if (user && user.emailVerified) {
      try {
        const batch = writeBatch(db);
        const shipRef = doc(db, 'shipments', newShipment.id);
        const notifRef = doc(db, 'notifications', notifId);
        batch.set(shipRef, {
          trackingCode: newShipment.trackingCode,
          ownerId: user.uid,
          customerName: newShipment.customerName.slice(0, 100),
          serviceTier: newShipment.serviceTier,
          status: newShipment.status,
          originCity: newShipment.originCity.slice(0, 120),
          destinationCity: newShipment.destinationCity.slice(0, 120),
          originAddress: newShipment.originAddress.slice(0, 200),
          destinationAddress: newShipment.destinationAddress.slice(0, 200),
          distanceKm: newShipment.distanceKm,
          weightKg: newShipment.weightKg,
          assemblyRequired: newShipment.assemblyRequired,
          assemblyPackage: newShipment.assemblyPackage.slice(0, 80),
          estimatedCostGbp: newShipment.estimatedCostGbp,
          paymentStatus: newShipment.paymentStatus,
          paymentRef: newShipment.paymentRef.slice(0, 40),
          driverId: newShipment.driverId,
          driverName: newShipment.driverName.slice(0, 100),
          progressPct: newShipment.progressPct,
          etaMinutes: newShipment.etaMinutes,
          notes: newShipment.notes.slice(0, 300),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(notifRef, {
          ownerId: user.uid,
          shipmentId: newShipment.id,
          trackingCode: newShipment.trackingCode,
          title: newNotif.title.slice(0, 120),
          message: newNotif.message.slice(0, 280),
          channel: newNotif.channel,
          read: false,
          createdAt: serverTimestamp(),
        });
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `shipments/${newShipment.id}`);
      }
    }

    setSelectedTrackingCode(newShipment.trackingCode);
    firePushToast(newNotif.title, newNotif.message);
    setActiveTab('tracking');
  };

  const handleAdvanceStatus = async (shipment: Shipment) => {
    if (!isAdmin) return;
    const idx = STATUS_SEQUENCE.indexOf(shipment.status);
    if (idx < 0 || idx >= STATUS_SEQUENCE.length - 1) return;

    const nextStatus = STATUS_SEQUENCE[idx + 1];
    const nextProgress = (idx + 1) * 25;
    const nextEta =
      nextStatus === 'delivered' ? 0 : Math.max(12, Math.round(shipment.etaMinutes * 0.45));
    const notifId = `notif-${Date.now()}`;
    const notifTitle =
      nextStatus === 'delivered'
        ? `${shipment.trackingCode} Delivered`
        : `${shipment.trackingCode} Updated`;
    const notifMessage =
      nextStatus === 'delivered'
        ? `${shipment.driverName} finished delivery in ${shipment.destinationCity}.`
        : `Now ${nextStatus.replace(/_/g, ' ')} (${nextProgress}%).`;

    setLocalShipments((prev) =>
      prev.map((s) =>
        s.id === shipment.id
          ? {
              ...s,
              status: nextStatus,
              progressPct: nextProgress,
              etaMinutes: nextEta,
              updatedAtIso: new Date().toISOString(),
            }
          : s
      )
    );
    try {
      await fetch(`/api/quotes/${shipment.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus, progressPct: nextProgress, etaMinutes: nextEta }),
      });
    } catch {
      // ignore
    }

    if (shipment.isCloudSynced && user && user.emailVerified) {
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'shipments', shipment.id), {
          status: nextStatus,
          progressPct: nextProgress,
          etaMinutes: nextEta,
          notes: shipment.notes.slice(0, 300),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'notifications', notifId), {
          ownerId: shipment.ownerId,
          shipmentId: shipment.id,
          trackingCode: shipment.trackingCode,
          title: notifTitle.slice(0, 120),
          message: notifMessage.slice(0, 280),
          channel: 'driver',
          read: false,
          createdAt: serverTimestamp(),
        });
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `shipments/${shipment.id}`);
      }
    }

    await handleSendUpdate(shipment.trackingCode, notifTitle, notifMessage);
  };

  const handlePingDriver = (driver: DriverUnit) => {
    setDrivers((prev) =>
      prev.map((d) =>
        d.id === driver.id
          ? {
              ...d,
              lat: Number((d.lat + 0.012).toFixed(4)),
              lng: Number((d.lng + 0.008).toFixed(4)),
            }
          : d
      )
    );
    firePushToast(`${driver.name} Ready`, `Active in ${driver.currentCity}`);
  };

  const handleMarkAllNotificationsRead = async () => {
    setLocalNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setServerUpdates((prev) => prev.map((n) => ({ ...n, read: true })));
    if (user && cloudNotifications.length > 0) {
      const unread = cloudNotifications.filter((n) => !n.read);
      if (unread.length > 0) {
        try {
          const batch = writeBatch(db);
          unread.forEach((n) => {
            batch.update(doc(db, 'notifications', n.id), { read: true });
          });
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, 'notifications');
        }
      }
    }
  };

  const navItems: { id: AppTab; label: string; mobileLabel: string; icon: React.ReactNode }[] = [
    { id: 'tracking', label: t.navTrack, mobileLabel: 'Track', icon: <MapPin className="h-4 w-4" /> },
    { id: 'quote', label: t.navBook, mobileLabel: 'Quote', icon: <Calculator className="h-4 w-4" /> },
    { id: 'fleet', label: t.navFleet, mobileLabel: 'Fleet', icon: <Truck className="h-4 w-4" /> },
  ];

  return (
    <APIProvider apiKey={MAPS_API_KEY} libraries={['places', 'routes', 'marker']} language="en" region="GB">
      <div className="relative min-h-screen flex flex-col yahya-royal-canvas text-slate-950 dark:text-white transition-colors overflow-x-hidden">
        {gmpQuotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}

        {/* REFINED MIDNIGHT SAPPHIRE & BURNISHED GOLD-Y BACKDROP */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden"
        >
          <div className="yahya-dot-matrix absolute inset-0 opacity-45" />
          <div className="gold-y-halo absolute w-[min(98vw,980px)] h-[min(98vw,980px)] rounded-full" />

          {/* Subtle Orbital Gold & Sapphire Rings */}
          <div className="absolute w-[min(92vw,880px)] h-[min(92vw,880px)] rounded-full border border-amber-500/20 dark:border-amber-300/20" />
          <div className="absolute w-[min(80vw,740px)] h-[min(80vw,740px)] rounded-full border border-sky-500/15 dark:border-sky-300/15" />

          {!logoLoadError && (
            <img
              src={BRAND_LOGO_URL}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setLogoLoadError(true)}
              className="w-[min(88vw,780px)] h-[min(88vw,780px)] object-contain rounded-full opacity-18 dark:opacity-45 brightness-95 contrast-105 select-none"
            />
          )}
          <svg
            viewBox="0 0 240 240"
            className="absolute w-[min(52vw,420px)] h-[min(52vw,420px)] opacity-22 dark:opacity-35 drop-shadow-[0_0_24px_rgba(212,165,42,0.35)]"
          >
            <defs>
              <linearGradient id="vibrantGoldY" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FEF3C7" />
                <stop offset="35%" stopColor="#F0C75E" />
                <stop offset="72%" stopColor="#C89328" />
                <stop offset="100%" stopColor="#85560B" />
              </linearGradient>
            </defs>
            <path
              d="M46 46 L120 132 L194 46 L160 46 L120 96 L80 46 Z M102 126 L138 126 L138 202 L102 202 Z"
              fill="url(#vibrantGoldY)"
            />
          </svg>
          <div className="yahya-backdrop-scrim absolute inset-0" />
        </div>

        {/* Responsive Top Bar (Compact 1-row on Phones, Full Nav on Tablet/Desktop) */}
        <header className="sticky top-0 z-30 border-b border-amber-400/35 bg-white/90 dark:bg-[#061636]/88 backdrop-blur-md shadow-[0_4px_24px_rgba(3,10,28,0.28)]">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 sm:py-3 flex items-center justify-between gap-2 sm:gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('tracking')}
              className="flex items-center gap-2 sm:gap-3 cursor-pointer text-left min-w-0"
            >
              <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-full border-2 border-amber-400 shadow-[0_0_20px_rgba(245,197,66,0.55)] overflow-hidden bg-[#081C45] shrink-0 flex items-center justify-center">
                {!logoLoadError ? (
                  <img
                    src={BRAND_LOGO_URL}
                    alt="Yahya Logistics Gold Y"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover scale-110"
                  />
                ) : (
                  <span className="text-lg sm:text-xl font-extrabold gold-shimmer font-display">Y</span>
                )}
              </div>
              <div className="min-w-0">
                <div className="text-sm sm:text-xl font-extrabold tracking-tight gold-shimmer font-display truncate">
                  {t.brandName}
                </div>
                <a
                  href="tel:07518363221"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-mono font-bold text-amber-700 dark:text-amber-300 hover:underline"
                >
                  <Phone className="h-3 w-3 shrink-0" />
                  <span>07518363221</span>
                </a>
              </div>
            </button>

            <nav className="hidden md:flex items-center gap-2 overflow-x-auto py-1">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 shadow-[0_0_16px_rgba(245,197,66,0.45)]'
                        : 'bg-slate-900/5 dark:bg-white/10 text-slate-900 dark:text-white hover:bg-amber-400/20'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <PWAInstallButton />

              <label className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-full bg-slate-900/5 dark:bg-white/10 text-xs font-bold text-slate-900 dark:text-amber-200 cursor-pointer">
                <Globe className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-500 shrink-0" />
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as Language)}
                  aria-label="Language"
                  className="bg-transparent text-xs font-bold focus:outline-none cursor-pointer"
                >
                  <option value="en" className="bg-white dark:bg-[#0B2354] text-slate-900 dark:text-white">EN</option>
                  <option value="ar" className="bg-white dark:bg-[#0B2354] text-slate-900 dark:text-white">AR</option>
                  <option value="fr" className="bg-white dark:bg-[#0B2354] text-slate-900 dark:text-white">FR</option>
                  <option value="es" className="bg-white dark:bg-[#0B2354] text-slate-900 dark:text-white">ES</option>
                </select>
              </label>

              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                className="p-2 rounded-full bg-slate-900/5 dark:bg-white/10 text-slate-900 dark:text-amber-300 hover:bg-amber-400/20 cursor-pointer"
                aria-label="Dark or Light Mode"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={() => setNotificationsOpen(true)}
                className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-full bg-slate-900/5 dark:bg-white/10 text-xs font-bold text-slate-900 dark:text-amber-300 cursor-pointer"
                aria-label="Live Updates"
              >
                <Bell className="h-4 w-4 text-amber-500" />
                <span className="font-mono">{unreadCount}</span>
              </button>

              {user ? (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-full border border-amber-400/50 bg-slate-900/5 dark:bg-white/10 text-xs font-bold text-slate-900 dark:text-white cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                  <span className="hidden sm:inline max-w-[80px] truncate">{user.displayName || t.signOut}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-full border border-amber-400/60 bg-amber-400/20 text-xs font-bold text-amber-900 dark:text-amber-300 cursor-pointer"
                >
                  <LogIn className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">{t.signInGoogle}</span>
                </button>
              )}
            </div>
          </div>
        </header>

        {authError && (
          <div className="relative z-20 max-w-7xl mx-auto w-full px-4 sm:px-6 pt-3">
            <div className="text-xs font-semibold text-rose-500 float-text">{authError}</div>
          </div>
        )}

        {/* FLOATING WORKSPACE */}
        <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 pb-24 md:pb-8">
          {activeTab === 'tracking' && (
            <LiveTrackingPanel
              t={t}
              shipments={shipments}
              notifications={notifications}
              selectedTrackingCode={selectedTrackingCode}
              isAdmin={isAdmin}
              onSelectTrackingCode={setSelectedTrackingCode}
              onAdvanceStatus={handleAdvanceStatus}
            />
          )}

          {activeTab === 'quote' && (
            <QuoteAndPaymentPanel
              t={t}
              userId={user?.uid || 'guest'}
              userName={user?.displayName || 'Guest Customer'}
              isGuest={!user}
              onCreateOrder={handleCreateOrder}
            />
          )}

          {activeTab === 'fleet' && (
            <DriverFleetPanel
              t={t}
              drivers={drivers}
              shipments={shipments}
              isAdmin={isAdmin}
              onAdvanceShipment={handleAdvanceStatus}
              onPingDriver={handlePingDriver}
            />
          )}
        </main>

        {/* Notifications Drawer */}
        <NotificationsDrawer
          t={t}
          open={notificationsOpen}
          onClose={() => setNotificationsOpen(false)}
          notifications={notifications}
          pushPermission={pushPermission}
          onEnablePush={handleEnablePush}
          onMarkAllRead={handleMarkAllNotificationsRead}
          onSelectTrackingCode={(code) => {
            setSelectedTrackingCode(code);
            setActiveTab('tracking');
          }}
        />

        {/* Live Push Toast */}
        {toastAlert && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-20 md:bottom-5 end-3 md:end-5 z-50 max-w-[calc(100vw-1.5rem)] sm:max-w-xs rounded-xl border border-amber-400/70 bg-white/95 dark:bg-[#0B2354]/95 p-4 shadow-2xl"
          >
            <div className="text-sm font-bold text-amber-600 dark:text-amber-400">
              {toastAlert.title}
            </div>
            <div className="text-xs text-slate-800 dark:text-slate-100 mt-0.5">
              {toastAlert.message}
            </div>
          </div>
        )}

        <OfflineIndicator />

        {/* Mobile Bottom Thumb Bar (All Phone Widths & Safe Areas) */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-amber-400/50 bg-white/95 dark:bg-[#092152]/95 backdrop-blur-md pb-safe shadow-[0_-6px_24px_rgba(4,14,38,0.3)]"
        >
          <div className="grid grid-cols-3 items-center">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`min-h-[54px] flex flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                    isActive
                      ? 'text-amber-600 dark:text-amber-300'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <span
                    className={`p-1.5 rounded-full transition-colors ${
                      isActive ? 'bg-amber-400 text-slate-950 shadow-sm' : ''
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span className="truncate max-w-full">{item.mobileLabel}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </APIProvider>
  );
}
