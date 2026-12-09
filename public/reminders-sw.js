// Study reminders for the website, loaded into the service worker (see vite.config.ts).
// An installed Chrome app gets a "periodicsync" wake-up now and then; if a reminder is owed, it is shown here.
// The decision matches dueNow() in src/lib/reminders.ts; reminders.test.ts checks the two agree.
/* eslint-disable no-restricted-globals */

const CC_TAG = 'cc-study-reminder';
const CC_ROUTE = '#/cards';

self.ccReminderDue = function (now, reminder, done, shownOn) {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String((reminder && reminder.time) || '').trim());
  if (!m || !reminder.on || done) return false;
  const at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Number(m[1]), Number(m[2]), 0, 0);
  return now >= at && shownOn !== now.toLocaleDateString('en-CA');
};

// The app's own IndexedDB (made by Dexie as "ready-seats"); this only reads and writes the kv table, and never creates it.
function ccOpen() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('ready-seats');
    req.onupgradeneeded = () => req.transaction.abort(); // no app data on this device yet
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
function ccGet(db, keys) {
  return new Promise((resolve, reject) => {
    const out = {};
    const tx = db.transaction('kv', 'readonly');
    const store = tx.objectStore('kv');
    for (const k of keys) store.get(k).onsuccess = (e) => { out[k] = e.target.result ? e.target.result.v : undefined; };
    tx.oncomplete = () => resolve(out);
    tx.onerror = () => reject(tx.error);
  });
}
function ccPut(db, k, v) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', 'readwrite');
    tx.objectStore('kv').put({ k, v });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function ccCheck() {
  const db = await ccOpen();
  try {
    const s = await ccGet(db, ['reminder', 'days', 'profile', 'remindedOn']);
    const now = new Date();
    const items = (s.profile && s.profile.minutes) || 10;
    const done = ((s.days || {})[now.toLocaleDateString('en-CA')] || 0) >= items;
    if (!self.ccReminderDue(now, s.reminder, done, s.remindedOn || null)) return;
    await self.registration.showNotification('Time to study', {
      body: `Your ${items} ${items === 1 ? 'item' : 'items'} for today are ready in Cadet Compass.`,
      icon: './icons/icon-192.png', badge: './icons/icon-192.png', tag: CC_TAG, data: { route: CC_ROUTE },
    });
    await ccPut(db, 'remindedOn', now.toLocaleDateString('en-CA'));
  } finally {
    db.close();
  }
}

self.addEventListener('periodicsync', (e) => {
  if (e.tag === CC_TAG) e.waitUntil(ccCheck().catch(() => {}));
});

// Tapping the reminder brings an open Cadet Compass window forward on today's cards, or opens one.
self.addEventListener('notificationclick', (e) => {
  if (e.notification.tag !== CC_TAG) return;
  e.notification.close();
  e.waitUntil((async () => {
    const url = new URL('./' + CC_ROUTE, self.registration.scope).href;
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const open = wins.find((w) => w.url.startsWith(self.registration.scope));
    if (open) { await open.focus(); return open.navigate(url).catch(() => {}); }
    return self.clients.openWindow(url);
  })());
});
