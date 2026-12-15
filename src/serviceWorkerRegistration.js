// Service worker registration for the Armagram PWA.
// - Production (`npm run build`): registers the Workbox-generated
//   `/service-worker.js` with full precaching and offline support.
// - Development (`npm start`): registers `/dev-sw.js`, a lightweight
//   network-first worker, so the dev server is installable as a PWA too.

const isLocalhost = Boolean(
  window.location.hostname === 'localhost' ||
    // [::1] is the IPv6 localhost address.
    window.location.hostname === '[::1]' ||
    // 127.0.0.0/8 are considered localhost for IPv4.
    window.location.hostname.match(/^127(?:\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)){3}$/)
);

function getServiceWorkerUrl() {
  const baseUrl = process.env.PUBLIC_URL || '';
  if (process.env.NODE_ENV === 'production') {
    return `${baseUrl}/service-worker.js`;
  }
  return `${baseUrl}/dev-sw.js`;
}

export function register(config) {
  if (!('serviceWorker' in navigator)) {
    return;
  }

  // The URL constructor is available in all browsers that support SW.
  const publicUrl = new URL(process.env.PUBLIC_URL || '/', window.location.href);
  if (publicUrl.origin !== window.location.origin) {
    // Our service worker won't work if PUBLIC_URL is on a different origin
    // from what our page is served on (e.g. assets served from a CDN).
    return;
  }

  window.addEventListener('load', () => {
    const swUrl = getServiceWorkerUrl();

    registerValidSW(swUrl, config).catch((error) => {
      console.error('Error during service worker registration:', error);
    });
  });
}

function registerValidSW(swUrl, config) {
  return navigator.serviceWorker.register(swUrl, { scope: '/' }).then(
    (registration) => {
      registration.onupdatefound = () => {
        const installingWorker = registration.installing;
        if (installingWorker == null) {
          return;
        }
        installingWorker.onstatechange = () => {
          if (installingWorker.state !== 'installed') {
            return;
          }
          if (navigator.serviceWorker.controller) {
            // New content is available; the previous worker keeps serving
            // the old version until all tabs are closed, unless the page
            // asks the waiting worker to skip waiting.
            console.log(
              'New content is available and will be used when all ' +
                'tabs for this page are closed. See https://cra.link/PWA.'
            );
            if (config && config.onUpdate) {
              config.onUpdate(registration);
            }
          } else {
            console.log('Content is cached for offline use.');
            if (config && config.onSuccess) {
              config.onSuccess(registration);
            }
          }
        };
      };

      if (isLocalhost && process.env.NODE_ENV === 'production') {
        console.log(
          'This web app is being served cache-first by a service ' +
            'worker. To learn more, visit https://cra.link/PWA'
        );
      }

      return registration;
    }
  );
}

export function unregister() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.ready
      .then((registration) => {
        registration.unregister();
      })
      .catch((error) => {
        console.error(error.message);
      });
  }
}
