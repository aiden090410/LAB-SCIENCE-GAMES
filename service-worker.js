
const CACHE_NAME = 'lab-science-games-v4';

const APP_FILES = [
  './',
  './index.html'
];

// 새 버전 설치
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

// 이전 캐시 정리 및 새 버전 활성화
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();

      await Promise.all(
        keys
          .filter((key) => key.startsWith('lab-science-games-'))
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );

      await self.clients.claim();
    })()
  );
});

// 페이지에서 업데이트 활성화 요청
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// 네트워크 우선 방식
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin
  ) {
    return;
  }

  // HTML은 항상 최신 버전 우선
  if (
    request.mode === 'navigate' ||
    url.pathname.endsWith('.html')
  ) {
    event.respondWith(
      (async () => {
        try {
          return await fetch(request, {
            cache: 'no-store'
          });
        } catch (error) {
          const cache = await caches.open(CACHE_NAME);
          const cached = await cache.match(request);

          if (cached) return cached;

          throw error;
        }
      })()
    );

    return;
  }

  // 기타 정적 파일
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      try {
        const response = await fetch(request);

        if (response.ok && response.type === 'basic') {
          await cache.put(request, response.clone());
        }

        return response;
      } catch (error) {
        const cached = await cache.match(request);

        if (cached) return cached;

        throw error;
      }
    })()
  );
});
