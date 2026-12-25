import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.moneytracker.app',
  appName: 'MoneyTracker',
  webDir: 'dist',
  server: {
    androidScheme: 'http',
  },
};

export default config;
