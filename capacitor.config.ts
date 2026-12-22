// Capacitor configuration for wrapping Spotifi into an Android APK.
// Install Capacitor when ready: npm i @capacitor/core && npm i -D @capacitor/cli @capacitor/android
const config = {
  appId: 'com.spotifi.musicplayer',
  appName: 'Spotifi',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    cleartext: false,
  },
  android: {
    backgroundColor: '#09090b',
    allowMixedContent: false,
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      backgroundColor: '#09090b',
      showSpinner: false,
    },
  },
};

export default config;
