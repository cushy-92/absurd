const root = self.registration.scope;
const cachePrefix = 'absurd-shell:' + root + ':v';
const CACHE = cachePrefix + '@VERSION@';
const SHELL_MARKER = '<meta name="absurd-shell-version" content="@VERSION@" />';
const shell = new URL('./', root).href;
const firestoreAsset = new URL("vendor/firebase-firestore-compat.js?v=13.3.0", root).href;
const assets = new Set([
  new URL('auth-client.js?v=session-restore-4', root).href,
  new URL('vendor/firebase-app-compat.js?v=13.3.0', root).href,
  new URL('vendor/firebase-app-check-compat.js?v=13.3.0', root).href,
  new URL('vendor/firebase-auth-compat.js?v=13.3.0', root).href,
  firestoreAsset,
  new URL('app.css?v=@VERSION@', root).href,
  new URL('app.js?v=@VERSION@', root).href,
  new URL('fonts/manrope-cyrillic-ext-wght-normal.woff2', root).href,
  new URL('fonts/manrope-cyrillic-wght-normal.woff2', root).href,
  new URL('fonts/manrope-greek-wght-normal.woff2', root).href,
  new URL('fonts/manrope-latin-ext-wght-normal.woff2', root).href,
  new URL('fonts/manrope-latin-wght-normal.woff2', root).href,
  new URL('fonts/manrope-vietnamese-wght-normal.woff2', root).href,
  new URL('fonts/golos-text-cyrillic-ext-wght-normal.woff2', root).href,
  new URL('fonts/golos-text-cyrillic-wght-normal.woff2', root).href,
  new URL('fonts/golos-text-latin-ext-wght-normal.woff2', root).href,
  new URL('fonts/golos-text-latin-wght-normal.woff2', root).href,
  new URL('absurd-mark.svg', root).href,
  new URL('manifest.webmanifest', root).href,
  new URL('absurd-app-180.png', root).href,
  new URL('absurd-app-192.png', root).href,
  new URL('absurd-app-512.png', root).href,
  new URL('absurd-mark-192.png', root).href,
  new URL('absurd-mark-512.png', root).href,
]);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all([shell, ...[...assets].filter(url=>url!==firestoreAsset)].map(async url => {
      const response = await fetch(url === shell ? shell + '?shell=@VERSION@' : url, {
        mode: 'same-origin',
        cache: url.includes('/vendor/firebase-') ? 'force-cache' : 'reload',
      });
      if (!response.ok && response.type !== 'opaque') throw new Error('App asset unavailable');
      if (url === shell && !(await response.clone().text()).includes(SHELL_MARKER)) {
        throw new Error('Offline shell version not published yet');
      }
      await cache.put(url, response);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await Promise.all((await caches.keys()).filter(key => key.startsWith(cachePrefix) && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function offlinePage(cache) {
  const cached = await cache.match(shell);
  if (!cached) return null;
  const html = (await cached.text())
    .replace('<html lang="ru">', '<html lang="ru" data-offline-shell>')
    .replace(/<script defer src="\.\/vendor\/firebase-[^"]+"><\/script>/g, '')
    .replace(/<script>\s*\/\/ Returning devices[\s\S]*?<\/script>/, '');
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

self.addEventListener('push', event => {
  let payload;
  try { payload = event.data?.json(); } catch { return; }
  const { count, account, id } = payload || {};
  if (!Number.isSafeInteger(count) || count < 1) return;
  event.waitUntil((async () => {
    const body = count === 1 ? 'Один дедлайн в ближайшие 24 часа.' : 'Дедлайнов в ближайшие 24 часа: ' + count + '.';
    await self.registration.showNotification('Дедлайны Absurd', {
      body, tag: 'absurd-deadlines', icon: new URL('absurd-mark.svg', root).href,
    });
    if (typeof account !== 'string' || !/^[A-Za-z0-9_-]{20,128}$/.test(account) ||
        typeof id !== 'string' || !/^[a-f0-9]{30}$/.test(id)) return;
    try {
      const history = await caches.open('absurd-push-history:' + account);
      const receivedAt = Date.now();
      await history.put(new URL('push-history/' + receivedAt + '-' + id, root), new Response(JSON.stringify({ body, receivedAt })));
      const keys = (await history.keys()).sort((a, b) => b.url.localeCompare(a.url));
      await Promise.all(keys.slice(50).map(key => history.delete(key)));
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of windows) {
        if (client.url.startsWith(root)) client.postMessage({ type: 'absurd-push-history' });
      }
    } catch {}
  })());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const target = new URL('./#deadlines', root).href;
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const app = windows.find(client => client.url.startsWith(root));
    if (app) {
      const opened = await app.navigate(target).catch(() => null);
      if (opened) return opened.focus();
    }
    return self.clients.openWindow(target);
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const navigation = request.mode === 'navigate' &&
    (url.origin + url.pathname === shell || url.origin + url.pathname === new URL('index.html', root).href);
  if (!navigation && !assets.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = navigation ? shell : url.href;
    if (!navigation) {
      const cached = await cache.match(key);
      if (cached) return cached;
    }
    const network = async () => {
      try {
        const response = await fetch(request, navigation ? { cache: 'no-store' } : undefined);
        if (response.ok || response.type === 'opaque') {
          if (navigation && !(await response.clone().text()).includes(SHELL_MARKER)) return response;
          try { await cache.put(key, response.clone()); } catch {}
        } else if (navigation && response.status >= 500) {
          return (await offlinePage(cache)) || response;
        }
        return response;
      } catch {
        return (navigation ? await offlinePage(cache) : await cache.match(key)) || Response.error();
      }
    };
    // An explicit newer-version link must still check the origin. For ordinary
    // repeat visits, do not let a slow static server hold up the authenticated app.
    const requestedVersion = url.searchParams.get('v');
    const cached = navigation && (!requestedVersion || requestedVersion === '@VERSION@')
      ? await cache.match(shell) : null;
    if (!cached) return network();
    const pending = network();
    event.waitUntil(pending.then(() => {}, () => {}));
    let timer;
    const quick = new Promise(resolve => { timer = setTimeout(() => resolve(cached), 1200); });
    return Promise.race([pending, quick]).finally(() => clearTimeout(timer));
  })());
});
