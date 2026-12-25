// Turns normal YouTube addresses into TV ones, and back.

const HOSTS = ['www.youtube.com', 'youtube.com', 'm.youtube.com'];
const TV = 'https://www.youtube.com/tv';
const WEB = 'https://www.youtube.com';
const FEEDS = { subscriptions: 'FEsubscriptions', library: 'FElibrary', you: 'FElibrary' };

const isTv = (url) => url.pathname === '/tv' || url.pathname.startsWith('/tv/');

// Returns the address to go to, or null to stay. Pages the TV interface has no
// version of, such as youtube.com/activate, are left alone.
export async function route(address, tvMode) {
  const url = new URL(address);
  if (!HOSTS.includes(url.hostname) || isTv(url) === tvMode) return null;
  return tvMode ? toTv(url) : toWeb(url);
}

async function toTv(url) {
  const [, first, second] = url.pathname.split('/');
  const query = url.searchParams;
  const browse = (id) => `${TV}#/browse?c=${encodeURIComponent(id)}`;

  switch (first) {
    case '':
      return TV;
    case 'watch':
      return `${TV}#/watch${url.search}`;
    case 'shorts':
    case 'live': {
      if (!second) return null;
      query.set('v', second);
      return `${TV}#/watch?${query}`;
    }
    case 'results':
      return `${TV}#/search?q=${encodeURIComponent(query.get('search_query') ?? '')}`;
    case 'playlist':
      return query.has('list') ? browse(`VL${query.get('list')}`) : null;
    case 'feed':
      return FEEDS[second] ? browse(FEEDS[second]) : TV;
    case 'channel':
      return second ? browse(second) : null;
    case 'c':
    case 'user':
      break;
    default:
      if (!first.startsWith('@')) return null;
  }
  const id = await channelId(WEB + url.pathname);
  return id ? browse(id) : TV;
}

// The TV interface only knows channels by their ID. A channel's normal page has it.
async function channelId(address) {
  try {
    const page = await (await fetch(address, { signal: AbortSignal.timeout(8000) })).text();
    return page.match(/youtube\.com\/channel\/(UC[\w-]{22})"/)?.[1];
  } catch {
    return null;
  }
}

function toWeb(url) {
  if (!url.hash.startsWith('#/')) return `${WEB}/`;
  const inner = new URL(url.hash.slice(1), WEB);
  const id = inner.searchParams.get('c') ?? '';
  if (inner.pathname === '/watch') return `${WEB}/watch${inner.search}`;
  if (inner.pathname === '/search') {
    return `${WEB}/results?search_query=${encodeURIComponent(inner.searchParams.get('q') ?? '')}`;
  }
  if (id.startsWith('UC')) return `${WEB}/channel/${id}`;
  if (id.startsWith('VL')) return `${WEB}/playlist?list=${id.slice(2)}`;
  return `${WEB}/`;
}
