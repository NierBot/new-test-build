import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.wardasgranola.app',
  appName: "Warda's Crunshy Granola",
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#FFF8F2',
  },
  plugins: {
    StatusBar: {
      overlaysWebView: false,
      style: 'DARK',
      backgroundColor: '#FFF8F2',
    },
  },
};

export default config;
