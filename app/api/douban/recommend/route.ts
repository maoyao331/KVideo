import { NextResponse } from 'next/server';

export const runtime = 'edge';

const USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

type JsonRecord = Record<string, unknown>;

const TV_TAG_MAP: Record<string, { category: string; type: string }> = {
  热门: { category: 'tv', type: 'tv' },
  国产剧: { category: 'tv', type: 'tv_domestic' },
  美剧: { category: 'tv', type: 'tv_american' },
  日剧: { category: 'tv', type: 'tv_japanese' },
  韩剧: { category: 'tv', type: 'tv_korean' },
  日本动画: { category: 'tv', type: 'tv_animation' },
  动画: { category: 'tv', type: 'tv_animation' },
  纪录片: { category: 'tv', type: 'tv_documentary' },
  综艺: { category: 'show', type: 'show' },
  国内综艺: { category: 'show', type: 'show_domestic' },
  国外综艺: { category: 'show', type: 'show_foreign' },
};

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function proxyCover(cover: unknown): unknown {
  return typeof cover === 'string' && cover
    ? `/api/douban/image?url=${encodeURIComponent(cover)}`
    : cover;
}

async function fetchLegacy(
  type: string,
  tag: string,
  pageLimit: string,
  pageStart: string,
): Promise<{ data: JsonRecord; subjects: JsonRecord[] }> {
  const url = `https://movie.douban.com/j/search_subjects?type=${type}&tag=${encodeURIComponent(tag)}&sort=recommend&page_limit=${pageLimit}&page_start=${pageStart}`;
  const response = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Referer: 'https://movie.douban.com/' },
    next: { revalidate: 3600 },
  });
  if (!response.ok) throw new Error(`Douban API returned ${response.status}`);

  const json: unknown = await response.json();
  const data = isRecord(json) ? json : {};
  const subjects = Array.isArray(data.subjects)
    ? data.subjects.filter(isRecord).map((item) => ({ ...item, cover: proxyCover(item.cover) }))
    : [];
  return { data, subjects };
}

async function fetchRexxarTv(
  category: string,
  type: string,
  pageLimit: string,
  pageStart: string,
): Promise<JsonRecord[]> {
  const url = `https://m.douban.com/rexxar/api/v2/subject/recent_hot/tv?start=${pageStart}&limit=${pageLimit}&category=${category}&type=${type}`;
  const response = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Referer: 'https://m.douban.com/tv/' },
    next: { revalidate: 3600 },
  });
  if (!response.ok) throw new Error(`Douban rexxar API returned ${response.status}`);

  const json: unknown = await response.json();
  const items = isRecord(json) && Array.isArray(json.items) ? json.items.filter(isRecord) : [];
  return items.flatMap((item): JsonRecord[] => {
    const rawId = item.id;
    if (typeof rawId !== 'string' && typeof rawId !== 'number') return [];

    const pic = isRecord(item.pic) ? item.pic : {};
    const rating = isRecord(item.rating) ? item.rating.value : undefined;
    const cover = typeof pic.normal === 'string' ? pic.normal : pic.large;
    return [{
      id: String(rawId),
      title: typeof item.title === 'string' ? item.title : '',
      cover: proxyCover(cover),
      rate: typeof rating === 'number' && Number.isFinite(rating) ? rating.toFixed(1) : '',
      url: `https://movie.douban.com/subject/${rawId}/`,
      episodes_info: typeof item.episodes_info === 'string' ? item.episodes_info : '',
      is_new: Boolean(item.is_new),
    }];
  });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tag = searchParams.get('tag') || '热门';
  const pageLimit = searchParams.get('page_limit') || '20';
  const pageStart = searchParams.get('page_start') || '0';
  const type = searchParams.get('type') || 'movie';

  try {
    if (type === 'tv') {
      const mapped = TV_TAG_MAP[tag];
      if (mapped) {
        const subjects = await fetchRexxarTv(mapped.category, mapped.type, pageLimit, pageStart);
        return NextResponse.json({ subjects });
      }

      const legacy = await fetchLegacy(type, tag, pageLimit, pageStart).catch(() => null);
      if (legacy?.subjects.length) {
        return NextResponse.json({ ...legacy.data, subjects: legacy.subjects });
      }
      const subjects = await fetchRexxarTv('tv', 'tv', pageLimit, pageStart);
      return NextResponse.json({ subjects });
    }

    const legacy = await fetchLegacy(type, tag, pageLimit, pageStart);
    return NextResponse.json({ ...legacy.data, subjects: legacy.subjects });
  } catch (error) {
    console.error('Douban API error:', error);
    return NextResponse.json(
      { subjects: [], error: 'Failed to fetch recommendations' },
      { status: 500 },
    );
  }
}
