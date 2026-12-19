import type { Language } from '../types/logistics';

export interface TranslationSet {
  dir: 'ltr' | 'rtl';
  brandName: string;
  navTrack: string;
  navBook: string;
  navFleet: string;
  navAdmin: string;
  navAdvert: string;
  ctaBookNow: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroTrackPlaceholder: string;
  heroTrackButton: string;
  heroWatchAdvert: string;
  kpiActiveShipments: string;
  kpiOnTimeRate: string;
  kpiActiveDrivers: string;
  kpiAvgAssembly: string;
  trackingTitle: string;
  trackingSubtitle: string;
  statusConfirmed: string;
  statusPickedUp: string;
  statusInTransit: string;
  statusOutForDelivery: string;
  statusDelivered: string;
  quoteTitle: string;
  quoteSubtitle: string;
  originLabel: string;
  destinationLabel: string;
  serviceTierLabel: string;
  tierExpress: string;
  tierFreight: string;
  tierAssembly: string;
  weightLabel: string;
  assemblyOptionLabel: string;
  urgencyLabel: string;
  totalEstimateLabel: string;
  proceedToPayment: string;
  paymentTitle: string;
  paymentSubtitle: string;
  payNowButton: string;
  driversTitle: string;
  driversSubtitle: string;
  advanceMilestone: string;
  adminTitle: string;
  adminSubtitle: string;
  exportCsv: string;
  exportReport: string;
  advertTitle: string;
  advertSubtitle: string;
  playAdvert: string;
  pauseAdvert: string;
  restartAdvert: string;
  downloadVideo: string;
  generateAiScript: string;
  notificationsTitle: string;
  enablePush: string;
  markAllRead: string;
  signInGoogle: string;
  signOut: string;
  slogan: string;
  expertTag: string;
  phoneLabel: string;
}

export const TRANSLATIONS: Record<Language, TranslationSet> = {
  en: {
    dir: 'ltr',
    brandName: 'Yahya Logistics',
    navTrack: 'Track',
    navBook: 'Get Quote',
    navFleet: 'Drivers',
    navAdmin: 'Boss Panel',
    navAdvert: '30s Video',
    ctaBookNow: 'Get Quote',
    heroEyebrow: 'Delivery & Assembly · 07518363221',
    heroTitle: 'Simple UK Delivery & Assembly.',
    heroSubtitle: 'Track parcels, get a free UK estimate, and watch your 30s video ad.',
    heroTrackPlaceholder: 'Enter code (YL-849201)',
    heroTrackButton: 'Find',
    heroWatchAdvert: 'Play 30s Video',
    kpiActiveShipments: 'Active Orders',
    kpiOnTimeRate: 'On Time',
    kpiActiveDrivers: 'Drivers',
    kpiAvgAssembly: 'Rating',
    trackingTitle: 'Track & Live Updates',
    trackingSubtitle: 'Live UK parcel map and updates.',
    statusConfirmed: 'Booked',
    statusPickedUp: 'Picked Up',
    statusInTransit: 'On The Way',
    statusOutForDelivery: 'Near You',
    statusDelivered: 'Delivered',
    quoteTitle: 'Get a Free Estimate (Guest)',
    quoteSubtitle: 'Guide price only — final price confirmed by Yahya Logistics Admin.',
    originLabel: 'Pick Up From',
    destinationLabel: 'Deliver To',
    serviceTierLabel: 'Service',
    tierExpress: 'Parcel',
    tierFreight: 'Big Van',
    tierAssembly: 'Build & Fit',
    weightLabel: 'Weight (kg)',
    assemblyOptionLabel: 'Assembly',
    urgencyLabel: 'Speed',
    totalEstimateLabel: 'Estimated Price (Not Final)',
    proceedToPayment: 'Request Free Quote',
    paymentTitle: 'Estimate Hold Request',
    paymentSubtitle: 'No real charge — Admin Boss confirms your final price first.',
    payNowButton: 'Send Estimate Hold',
    driversTitle: 'Our UK Drivers',
    driversSubtitle: 'Live UK driver locations.',
    advanceMilestone: 'Next Step',
    adminTitle: 'Admin Boss Control',
    adminSubtitle: 'Set final prices, approve quotes, assign drivers & send updates.',
    exportCsv: 'Save Excel',
    exportReport: 'Save Report',
    advertTitle: '30s Advert Video',
    advertSubtitle: 'Your 30-second video.',
    playAdvert: 'Play',
    pauseAdvert: 'Pause',
    restartAdvert: 'Restart',
    downloadVideo: 'Save Video',
    generateAiScript: 'New Script',
    notificationsTitle: 'Live Updates',
    enablePush: 'Turn On Alerts',
    markAllRead: 'Clear',
    signInGoogle: 'Admin Sign In',
    signOut: 'Sign Out',
    slogan: 'You Name It, We Deliver It.',
    expertTag: 'Delivery & Assembly',
    phoneLabel: '07518363221',
  },
  ar: {
    dir: 'rtl',
    brandName: 'يحيى للوجستيات',
    navTrack: 'تتبع الشحنة',
    navBook: 'تسعير وحجز',
    navFleet: 'الأسطول المباشر',
    navAdmin: 'التحليلات',
    navAdvert: 'إعلان 30 ثانية',
    ctaBookNow: 'احجز شحنة',
    heroEyebrow: 'خبراء التوصيل والتركيب · اتصال مباشر 07518363221',
    heroTitle: 'شحن عالمي وتركيب احترافي بدقة متناهية.',
    heroSubtitle:
      'تتبع فوري عبر GPS، وحساب آلي للتكلفة حسب المسافة، وخدمة التوصيل والتركيب في الموقع، وإدارة الأسطول من منصة واحدة متكاملة.',
    heroTrackPlaceholder: 'أدخل رقم التتبع (مثال YL-849201)',
    heroTrackButton: 'تتبع الآن',
    heroWatchAdvert: 'شاهد الإعلان (30 ثانية)',
    kpiActiveShipments: 'الشحنات النشطة',
    kpiOnTimeRate: 'نسبة التسليم بالموعد',
    kpiActiveDrivers: 'مركبات الأسطول',
    kpiAvgAssembly: 'رضا خدمة التركيب',
    trackingTitle: 'التتبع المباشر للشحنات والمسارات',
    trackingSubtitle: 'بيانات حية عبر الممرات المحلية والدولية مع توثيق كل مرحلة.',
    statusConfirmed: 'تم تأكيد الطلب',
    statusPickedUp: 'تم الاستلام',
    statusInTransit: 'قيد النقل',
    statusOutForDelivery: 'خرج للتسليم',
    statusDelivered: 'تم التسليم والتركيب',
    quoteTitle: 'إدارة الطلبات وحاسبة التكلفة التلقائية',
    quoteSubtitle: 'احسب التكلفة الدقيقة حسب المسافة والوزن واختر باقة التوصيل والتركيب.',
    originLabel: 'نقطة الاستلام',
    destinationLabel: 'وجهة التسليم',
    serviceTierLabel: 'فئة الخدمة',
    tierExpress: 'توصيل سريع',
    tierFreight: 'شحن تجاري',
    tierAssembly: 'توصيل وتركيب',
    weightLabel: 'وزن الشحنة (كجم)',
    assemblyOptionLabel: 'باقة التركيب المتخصصة',
    urgencyLabel: 'أولوية الإرسال',
    totalEstimateLabel: 'التكلفة الإجمالية المضمونة',
    proceedToPayment: 'المتابعة للدفع الآمن',
    paymentTitle: 'بوابة الدفع الآمنة',
    paymentSubtitle: 'معاملة مشفرة بالكامل مع إصدار فوري لبوليصة الشحن.',
    payNowButton: 'تأكيد الدفع والإرسال',
    driversTitle: 'تتبع السائقين المباشر والأسطول',
    driversSubtitle: 'مراقبة الإحداثيات الحية للسائقين وتحديث مراحل التسليم والتركيب.',
    advanceMilestone: 'تحديث المرحلة',
    adminTitle: 'لوحة تحكم الإدارة والتقارير',
    adminSubtitle: 'تحليلات فورية للإيرادات وحجم الشحنات وتصدير التقارير.',
    exportCsv: 'تصدير CSV',
    exportReport: 'تصدير تقرير JSON',
    advertTitle: 'استوديو الإعلان الترويجي (30 ثانية)',
    advertSubtitle: 'فيديو إعلاني احترافي لمدة 30 ثانية لشركة يحيى للوجستيات مع تحميل مباشر.',
    playAdvert: 'تشغيل الإعلان',
    pauseAdvert: 'إيقاف مؤقت',
    restartAdvert: 'إعادة التشغيل',
    downloadVideo: 'تحميل الفيديو (.webm)',
    generateAiScript: 'كتابة سيناريو بالذكاء الاصطناعي',
    notificationsTitle: 'الإشعارات الفورية',
    enablePush: 'تفعيل تنبيهات المتصفح',
    markAllRead: 'مسح الكل',
    signInGoogle: 'تسجيل الدخول السحابي',
    signOut: 'تسجيل الخروج',
    slogan: 'أنت تطلب، ونحن نوصل.',
    expertTag: 'خبراء التوصيل والتركيب',
    phoneLabel: '07518363221',
  },
  fr: {
    dir: 'ltr',
    brandName: 'Yahya Logistics',
    navTrack: 'Suivi',
    navBook: 'Devis & Envoi',
    navFleet: 'Flotte Live',
    navAdmin: 'Analytique',
    navAdvert: 'Pub 30s',
    ctaBookNow: 'Expédier',
    heroEyebrow: 'Experts Livraison et Montage · Ligne Directe 07518363221',
    heroTitle: 'Fret Mondial & Montage sur Site de Précision.',
    heroSubtitle:
      'Suivi GPS en temps réel, estimation tarifaire automatique par distance, livraison et montage gants blancs et pilotage complet de la flotte.',
    heroTrackPlaceholder: 'Code de suivi (ex. YL-849201)',
    heroTrackButton: 'Suivre',
    heroWatchAdvert: 'Lire le Spot Pub 30s',
    kpiActiveShipments: 'Colis Actifs',
    kpiOnTimeRate: 'Ponctualité',
    kpiActiveDrivers: 'Unités en Ligne',
    kpiAvgAssembly: 'Note Montage',
    trackingTitle: 'Suivi de Colis & Itinéraire en Direct',
    trackingSubtitle: 'Télémétrie temps réel sur les corridors nationaux et internationaux.',
    statusConfirmed: 'Commande Confirmée',
    statusPickedUp: 'Enlevé',
    statusInTransit: 'En Transit',
    statusOutForDelivery: 'En Livraison',
    statusDelivered: 'Livré & Monté',
    quoteTitle: 'Gestion Géolocalisée & Estimateur de Tarif',
    quoteSubtitle: 'Calculez le tarif exact selon la distance, le poids et le niveau de montage.',
    originLabel: 'Hub de Départ',
    destinationLabel: 'Destination',
    serviceTierLabel: 'Niveau de Service',
    tierExpress: 'Courrier Express',
    tierFreight: 'Fret Commercial',
    tierAssembly: 'Livraison & Montage',
    weightLabel: 'Poids (kg)',
    assemblyOptionLabel: 'Forfait Montage Expert',
    urgencyLabel: 'Priorité',
    totalEstimateLabel: 'Devis Garanti',
    proceedToPayment: 'Paiement Sécurisé',
    paymentTitle: 'Passerelle de Paiement Sécurisée',
    paymentSubtitle: 'Paiement chiffré avec confirmation immédiate de prise en charge.',
    payNowButton: 'Payer & Expédier',
    driversTitle: 'Suivi Chauffeurs & Télémétrie Flotte',
    driversSubtitle: 'Position GPS des chauffeurs et validation des étapes de livraison.',
    advanceMilestone: 'Étape Suivante',
    adminTitle: 'Tableau de Bord Analytique & Rapports',
    adminSubtitle: 'Revenus en temps réel, performance flotte et exportation CSV/JSON.',
    exportCsv: 'Exporter CSV',
    exportReport: 'Exporter JSON',
    advertTitle: 'Studio Spot Vidéo Publicitaire 30s',
    advertSubtitle: 'Spot commercial HD de 30,0 secondes avec votre logo Yahya Logistics Ltd.',
    playAdvert: 'Lire Pub 30s',
    pauseAdvert: 'Pause',
    restartAdvert: 'Redémarrer',
    downloadVideo: 'Télécharger Vidéo (.webm)',
    generateAiScript: 'Générer Script IA',
    notificationsTitle: 'Notifications Push',
    enablePush: 'Activer Alertes',
    markAllRead: 'Tout Effacer',
    signInGoogle: 'Connexion Cloud',
    signOut: 'Déconnexion',
    slogan: 'Vous Nommez, Nous Livrons.',
    expertTag: 'Experts Livraison et Montage',
    phoneLabel: '07518363221',
  },
  es: {
    dir: 'ltr',
    brandName: 'Yahya Logistics',
    navTrack: 'Rastreo',
    navBook: 'Cotizar',
    navFleet: 'Flota Live',
    navAdmin: 'Analítica',
    navAdvert: 'Anuncio 30s',
    ctaBookNow: 'Enviar Ahora',
    heroEyebrow: 'Expertos en Entrega y Montaje · Línea Directa 07518363221',
    heroTitle: 'Carga Global y Montaje de Precisión en Sitio.',
    heroSubtitle:
      'Rastreo GPS en tiempo real, cálculo automático por distancia, entrega con montaje experto y control integral de conductores.',
    heroTrackPlaceholder: 'Código de rastreo (ej. YL-849201)',
    heroTrackButton: 'Rastrear',
    heroWatchAdvert: 'Ver Anuncio 30s',
    kpiActiveShipments: 'Envíos Activos',
    kpiOnTimeRate: 'Entrega Puntual',
    kpiActiveDrivers: 'Flota en Línea',
    kpiAvgAssembly: 'Índice Montaje',
    trackingTitle: 'Rastreo de Paquetes en Tiempo Real',
    trackingSubtitle: 'Telemetría en vivo en rutas nacionales e internacionales.',
    statusConfirmed: 'Pedido Confirmado',
    statusPickedUp: 'Recogido',
    statusInTransit: 'En Tránsito',
    statusOutForDelivery: 'En Reparto',
    statusDelivered: 'Entregado y Montado',
    quoteTitle: 'Gestión por Ubicación y Cotizador Automático',
    quoteSubtitle: 'Calcula tarifas exactas por distancia, peso y paquete de montaje.',
    originLabel: 'Origen / Recogida',
    destinationLabel: 'Destino / Entrega',
    serviceTierLabel: 'Tipo de Servicio',
    tierExpress: 'Mensajería Express',
    tierFreight: 'Carga Comercial',
    tierAssembly: 'Entrega y Montaje',
    weightLabel: 'Peso (kg)',
    assemblyOptionLabel: 'Paquete de Montaje',
    urgencyLabel: 'Prioridad',
    totalEstimateLabel: 'Cotización Instantánea',
    proceedToPayment: 'Ir al Pago Seguro',
    paymentTitle: 'Pasarela de Pago Segura',
    paymentSubtitle: 'Pago cifrado con emisión inmediata de guía de envío.',
    payNowButton: 'Autorizar y Enviar',
    driversTitle: 'Rastreo de Conductores en Vivo',
    driversSubtitle: 'Coordenadas GPS activas y control de hitos de entrega.',
    advanceMilestone: 'Avanzar Hito',
    adminTitle: 'Panel Administrativo y Reportes',
    adminSubtitle: 'Ingresos en tiempo real, métricas de flota y exportación de datos.',
    exportCsv: 'Exportar CSV',
    exportReport: 'Exportar JSON',
    advertTitle: 'Estudio de Anuncio en Video 30s',
    advertSubtitle: 'Comercial HD de 30.0 segundos con el emblema de Yahya Logistics Ltd.',
    playAdvert: 'Reproducir 30s',
    pauseAdvert: 'Pausar',
    restartAdvert: 'Reiniciar',
    downloadVideo: 'Descargar Video (.webm)',
    generateAiScript: 'Reescribir Guion con IA',
    notificationsTitle: 'Notificaciones Push',
    enablePush: 'Activar Alertas',
    markAllRead: 'Limpiar',
    signInGoogle: 'Acceso Cloud',
    signOut: 'Salir',
    slogan: 'Tú lo Nombras, Nosotros lo Entregamos.',
    expertTag: 'Expertos en Entrega y Montaje',
    phoneLabel: '07518363221',
  },
};
