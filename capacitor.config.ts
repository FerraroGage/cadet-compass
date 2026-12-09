import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.cadetcompass',
  appName: 'Cadet Compass',
  webDir: 'dist',
  plugins: {
    // Study reminders: the compass outline in the status bar, in the brand navy.
    LocalNotifications: { smallIcon: 'ic_stat_compass', iconColor: '#16324f' },
  },
};

export default config;
