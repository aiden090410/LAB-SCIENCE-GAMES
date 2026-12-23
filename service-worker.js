
const CACHE_NAME = 'lab-science-games-v2';

self.addEventListener('install', (event) => {
  // 새 버전이 설치되면 대기하지 않고 활성화
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // 이전 버전의 캐시 삭제
      const cacheNames = await caches.keys();

      await Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );

      // 열린 페이지에도 새 서비스 워커 적용
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // GET 요청과 같은 출처의 파일만 캐싱
  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin
  ) {
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      try {
        // 항상 서버에서 최신 파일을 먼저 요청
        const response = await fetch(request);

        if (response.ok) {
          await cache.put(request, response.clone());
        }

        return response;
      } catch (error) {
        // 인터넷 연결이 없으면 저장된 파일 사용
        const cached = await cache.match(request);

        if (cached) {
          return cached;
        }

        throw error;
      }
    })()
  );
});
