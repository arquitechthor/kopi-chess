import type { CapacitorConfig } from '@capacitor/cli';

// D4 of docs/plan-app-android.md: the app id and name.
const config: CapacitorConfig = {
  appId: 'com.arquitechthor.kopichess',
  appName: 'Kopi Chess',
  webDir: 'dist',
  // The unified Kopi login (login.kopitools.link) opens inside the app's WebView and comes back to
  // https://localhost/ (src/auth/kopiAccount.ts).
  server: { allowNavigation: ['login.kopitools.link'] },
};

export default config;
