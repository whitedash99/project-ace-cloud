self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let payload = {
    title: 'Project ACE',
    body: 'You have a new cloud alert.',
    url: '/app',
    tag: 'ace-alert',
    urgent: false,
    reminderId: null,
    actions: [
      { action: 'done', title: 'Mark Done' },
      { action: 'snooze', title: 'Snooze 15m' },
    ],
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      payload.body = event.data.text() || payload.body;
    }
  }

  const options = {
    body: payload.body,
    icon: '/icon-192x192.png',
    badge: '/icon-192x192.png',
    vibrate: payload.urgent
      ? [300, 100, 300, 100, 400]
      : [200, 100, 200],
    tag: payload.tag || 'ace-alert',
    renotify: Boolean(payload.urgent),
    requireInteraction: Boolean(payload.urgent),
    data: {
      url: payload.url || '/app',
      reminderId: payload.reminderId || null,
      tag: payload.tag || null,
    },
    actions:
      Array.isArray(payload.actions) && payload.actions.length > 0
        ? payload.actions
        : [
            { action: 'done', title: 'Mark Done' },
            { action: 'snooze', title: 'Snooze 15m' },
          ],
  };

  event.waitUntil(self.registration.showNotification(payload.title, options));
});

async function focusOrOpenApp(targetUrl) {
  const windowClients = await self.clients.matchAll({
    type: 'window',
    includeUncontrolled: true,
  });

  for (const client of windowClients) {
    if (client.url.includes('/app') && 'focus' in client) {
      await client.focus();
      if ('navigate' in client && targetUrl) {
        try {
          await client.navigate(targetUrl);
        } catch {
          // Ignore cross-origin or already-focused navigation rejections
        }
      }
      return client;
    }
  }

  if (self.clients.openWindow) {
    return self.clients.openWindow(targetUrl || '/app');
  }
  return null;
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const data = event.notification.data || {};
  const action = event.action;
  const targetUrl = data.url || '/app';

  if (action === 'done' || action === 'snooze') {
    event.waitUntil(
      (async () => {
        try {
          const response = await fetch('/api/reminders/action', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              reminderId: data.reminderId,
              tag: data.tag,
              action,
              snoozeMinutes: action === 'snooze' ? 15 : undefined,
            }),
          });

          const windowClients = await self.clients.matchAll({
            type: 'window',
            includeUncontrolled: true,
          });
          for (const client of windowClients) {
            client.postMessage({
              type: 'ACE_REMINDER_UPDATED',
              reminderId: data.reminderId,
              action,
            });
          }

          if (!response.ok) {
            await focusOrOpenApp(targetUrl);
          }
        } catch {
          await focusOrOpenApp(targetUrl);
        }
      })()
    );
    return;
  }

  event.waitUntil(focusOrOpenApp(targetUrl));
});
