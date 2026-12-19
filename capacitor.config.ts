import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'uk.yahyalogistics.app',
  appName: 'Yahya Logistics',
  webDir: 'dist',
  backgroundColor: '#051129',
  server: {
    androidScheme: 'https',
    iosScheme: 'capacitor',
  },
  android: {
    backgroundColor: '#051129',
  },
  ios: {
    backgroundColor: '#051129',
    contentInset: 'automatic',
  },
};

export default config;
