import assert from 'node:assert/strict';
import test from 'node:test';

import { GET } from '@/app/api/douban/recommend/route';

const rexxarResponse = {
  items: [{
    id: 123,
    title: '示例剧集',
    pic: { normal: 'https://img1.doubanio.com/cover.jpg' },
    rating: { value: 8.6 },
    episodes_info: '共 12 集',
    is_new: true,
  }],
};

test('movie recommendations keep the legacy endpoint and response metadata', async (context) => {
  let requestedUrl = '';
  context.mock.method(globalThis, 'fetch', async (input: string | URL | Request) => {
    requestedUrl = input.toString();
    return Response.json({ subjects: [{ id: 'm1', cover: 'https://img.example/movie.jpg' }], extra: 'kept' });
  });

  const response = await GET(new Request('https://one-tv.test/api/douban/recommend?type=movie&tag=科幻'));
  const data = await response.json() as { subjects: Array<{ cover: string }>; extra: string };

  assert.equal(response.status, 200);
  assert.match(requestedUrl, /movie\.douban\.com\/j\/search_subjects/);
  assert.match(requestedUrl, /type=movie/);
  assert.equal(data.extra, 'kept');
  assert.equal(data.subjects.length, 1);
  assert.match(data.subjects[0].cover, /^\/api\/douban\/image\?url=/);
});

test('built-in TV tags use Rexxar and normalize the existing subject fields', async (context) => {
  let requestedUrl = '';
  context.mock.method(globalThis, 'fetch', async (input: string | URL | Request) => {
    requestedUrl = input.toString();
    return Response.json(rexxarResponse);
  });

  const response = await GET(new Request(
    'https://one-tv.test/api/douban/recommend?type=tv&tag=国产剧&page_limit=5&page_start=10',
  ));
  const data = await response.json() as { subjects: Array<Record<string, unknown>> };

  assert.equal(response.status, 200);
  assert.match(requestedUrl, /m\.douban\.com\/rexxar\/api\/v2\/subject\/recent_hot\/tv/);
  assert.match(requestedUrl, /category=tv&type=tv_domestic/);
  assert.match(requestedUrl, /start=10&limit=5/);
  assert.deepEqual(data.subjects[0], {
    id: '123',
    title: '示例剧集',
    cover: `/api/douban/image?url=${encodeURIComponent('https://img1.doubanio.com/cover.jpg')}`,
    rate: '8.6',
    url: 'https://movie.douban.com/subject/123/',
    episodes_info: '共 12 集',
    is_new: true,
  });
});

test('unknown TV tags fall back to Rexxar hot TV when the legacy API is empty', async (context) => {
  const requestedUrls: string[] = [];
  context.mock.method(globalThis, 'fetch', async (input: string | URL | Request) => {
    const url = input.toString();
    requestedUrls.push(url);
    return url.includes('movie.douban.com')
      ? Response.json({ subjects: [] })
      : Response.json(rexxarResponse);
  });

  const response = await GET(new Request('https://one-tv.test/api/douban/recommend?type=tv&tag=我的自定义标签'));
  const data = await response.json() as { subjects: Array<{ title: string }> };

  assert.equal(response.status, 200);
  assert.equal(requestedUrls.length, 2);
  assert.match(requestedUrls[0], /tag=%E6%88%91%E7%9A%84%E8%87%AA%E5%AE%9A%E4%B9%89%E6%A0%87%E7%AD%BE/);
  assert.match(requestedUrls[1], /category=tv&type=tv$/);
  assert.equal(data.subjects[0].title, '示例剧集');
});

test('unavailable TV recommendation APIs keep the established error response', async (context) => {
  context.mock.method(globalThis, 'fetch', async () => new Response('unavailable', { status: 503 }));

  const response = await GET(new Request('https://one-tv.test/api/douban/recommend?type=tv&tag=热门'));
  const data = await response.json() as { subjects: unknown[]; error: string };

  assert.equal(response.status, 500);
  assert.deepEqual(data.subjects, []);
  assert.equal(data.error, 'Failed to fetch recommendations');
});
