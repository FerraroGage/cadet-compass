// Install help is shown on the website only: Android phones get the APK, iPhones and iPads add the site to the home screen.
export const APK_URL = 'https://github.com/FerraroGage/cadet-compass/releases/latest';
/** Inside the APK, Capacitor serves the app from https://localhost and adds its bridge. */
export const inApk = () => !!(window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.() || (location.protocol === 'https:' && location.hostname === 'localhost');
export const onAndroid = () => /Android/i.test(navigator.userAgent);
/** iPadOS reports itself as a Mac, so a touch screen gives it away. */
export const onIos = () => /iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
/** Already opened from the home screen icon. */
export const installed = () => inApk() || matchMedia('(display-mode: standalone)').matches || !!(navigator as { standalone?: boolean }).standalone;
export const platform = (): 'android' | 'ios' | null => (installed() ? null : onAndroid() ? 'android' : onIos() ? 'ios' : null);
