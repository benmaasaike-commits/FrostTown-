import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.glee.frostpine',
  appName: 'Frostpine: Rise of the Frost King',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
