import { precacheAndRoute, createHandlerBoundToURL } from "workbox-precaching";
import { registerRoute, NavigationRoute } from "workbox-routing";
import { CacheFirst } from "workbox-strategies";
import { ExpirationPlugin } from "workbox-expiration";

// Cache application files for offline use
const precacheManifest = self.__WB_MANIFEST || [];

precacheAndRoute(precacheManifest);

// Support offline navigation only when index.html is precached
const indexEntry = precacheManifest.find((entry) => {
  const pathname = new URL(entry.url, self.location.origin).pathname;
  return pathname === "/index.html";
});

if (indexEntry) {
  const navigationHandler = createHandlerBoundToURL(indexEntry.url);

  registerRoute(
    new NavigationRoute(navigationHandler, {
      denylist: [/^\/api\//],
    })
  );
}

// Cache Google Fonts
registerRoute(
  /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,
  new CacheFirst({
    cacheName: "google-fonts",
    plugins: [
      new ExpirationPlugin({
        maxEntries: 10,
        maxAgeSeconds: 60 * 60 * 24 * 365,
      }),
    ],
  })
);

// Receive background push notifications
self.addEventListener("push", (event) => {
  let data = {};

  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {
      body: event.data ? event.data.text() : "Time to check your tasks!",
    };
  }

  const title = data.title || "TrackYourDay";

  const options = {
    body: data.body || "Time to check your tasks!",
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    data: {
      url: data.url || "/",
    },
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

// Open app when notification is clicked
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const url = event.notification.data?.url || "/";

  event.waitUntil(
    self.clients.matchAll({
      type: "window",
      includeUncontrolled: true,
    }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client) {
          client.navigate(url);
          return client.focus();
        }
      }

      return self.clients.openWindow(url);
    })
  );
});