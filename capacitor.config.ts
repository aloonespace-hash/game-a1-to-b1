import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.lexiconblade.b1rpg',
  appName: 'Lexicon Blade B1',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#0e0b16',
    allowMixedContent: false,
  },
};

export default config;
