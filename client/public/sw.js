/**
 * Campus Event Management System - Service Worker
 * Simplified for development - handles offline gracefully
 */

const CACHE_NAME = 'campus-events-v1';

// Install - just activate immediately
self.addEventListener('install', (event) => {
  console.log('[SW] Installing...');
  self.skipWaiting();
});

// Activate - claim clients
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating...');
  event.waitUntil(self.clients.claim());
});

// Fetch - network first, no caching in dev
self.addEventListener('fetch', (event) => {
  // Skip non-GET requests
  if (event.request.method !== 'GET') return;
  
  // Skip API requests
  if (event.request.url.includes('/api/')) return;
  
  // Skip socket/websocket
  if (event.request.url.includes('socket')) return;
  
  // For all other requests, just fetch from network
  // Don't cache in development to avoid stale content
  event.respondWith(
    fetch(event.request).catch(() => {
      // If offline, return a simple response
      if (event.request.mode === 'navigate') {
        return new Response(
          '<!DOCTYPE html><html><head><title>Offline</title></head><body><h1>You are offline</h1><p>Please check your connection.</p></body></html>',
          { headers: { 'Content-Type': 'text/html' } }
        );
      }
      return new Response('Offline', { status: 503 });
    })
  );
});

// Push notifications
self.addEventListener('push', (event) => {
  const data = event.data?.json() || { title: 'Notification', body: 'New update' };
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: '/favicon.svg'
    })
  );
});

// Notification click
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow('/'));
});

console.log('[SW] Loaded');
