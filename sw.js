/* 아무것도 저장하지 않는다. 홈 화면에 설치할 수 있게 하려고 둘 뿐이다. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
