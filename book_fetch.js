/**
 * Adapter between an authorized JSON API and KINOKO's data model.
 *
 * Expected API responses (see README.md for the full contract):
 *   catalog/search: { items: [{ id, title, subtitle, coverUrl }], hasMore }
 *   book: { id, title, subtitle, summary, coverUrl, tags, sourceUrl,
 *           chapters: [{ id, title, subtitle, coverUrl,
 *                        pages: [{ url, headers }] }] }
 *
 * If your API uses different field names, change only the map* functions.
 */

const requestJson = require('./network');
const site = require('./site');
const cleanText = require('./text');

function requireArray(value, label) {
  if (!Array.isArray(value)) throw new Error(label + ' must be an array');
  return value;
}

function mapCatalogItem(item) {
  if (!item || item.id === undefined || item.id === null) {
    throw new Error('Catalog item is missing id');
  }
  return {
    id: String(item.id),
    // KINOKO controllers in this template use link as the stable book key.
    link: String(item.id),
    title: cleanText(item.title) || 'Untitled',
    subtitle: cleanText(item.subtitle),
    picture: site.resolveUrl(item.coverUrl || item.picture),
    pictureHeaders: item.coverHeaders || item.pictureHeaders || null,
    sourceUrl: item.sourceUrl ? site.resolveUrl(item.sourceUrl) : null
  };
}

function mapCatalogPage(payload) {
  const items = requireArray(payload && payload.items, 'items').map(mapCatalogItem);
  return {
    items: items,
    hasMore: Boolean(payload.hasMore)
  };
}

function mapPage(page) {
  const value = typeof page === 'string' ? { url: page } : page;
  if (!value || !value.url) throw new Error('Chapter page is missing url');
  return {
    url: site.resolveUrl(value.url),
    headers: value.headers || null
  };
}

function mapChapter(chapter, book) {
  if (!chapter || chapter.id === undefined || chapter.id === null) {
    throw new Error('Chapter is missing id');
  }
  return {
    id: String(chapter.id),
    link: String(book.id) + ':' + String(chapter.id),
    bookId: String(book.id),
    title: cleanText(chapter.title) || 'Chapter',
    subtitle: cleanText(chapter.subtitle),
    picture: site.resolveUrl(chapter.coverUrl || chapter.picture || book.coverUrl),
    pictureHeaders: chapter.coverHeaders || chapter.pictureHeaders || null,
    pages: requireArray(chapter.pages || [], 'chapter.pages').map(mapPage)
  };
}

function mapBook(payload) {
  if (!payload || payload.id === undefined || payload.id === null) {
    throw new Error('Book response is missing id');
  }
  const book = {
    id: String(payload.id),
    link: String(payload.id),
    title: cleanText(payload.title) || 'Untitled',
    subtitle: cleanText(payload.subtitle),
    summary: cleanText(payload.summary),
    picture: site.resolveUrl(payload.coverUrl || payload.picture),
    pictureHeaders: payload.coverHeaders || payload.pictureHeaders || null,
    tags: requireArray(payload.tags || [], 'tags').map(cleanText).filter(Boolean),
    sourceUrl: payload.sourceUrl ? site.resolveUrl(payload.sourceUrl) : null,
    downloadUrl: payload.downloadUrl ? site.resolveUrl(payload.downloadUrl) : null
  };
  book.list = requireArray(payload.chapters || [], 'chapters').map(function (chapter) {
    return mapChapter(chapter, payload);
  });
  return book;
}


function isDemoMode() {
  return !site.config.baseUrl || site.config.baseUrl.indexOf('example.com') !== -1;
}

const DEMO_ITEMS = [
  { id: 'example-1', title: '範例作品 1', subtitle: '範例作者 A', coverUrl: 'https://placehold.co/300x400/png?text=Example+1', sourceUrl: 'https://example.com/books/example-1' },
  { id: 'example-2', title: '範例作品 2', subtitle: '範例作者 B', coverUrl: 'https://placehold.co/300x400/png?text=Example+2', sourceUrl: 'https://example.com/books/example-2' },
  { id: 'example-3', title: '範例作品 3', subtitle: '範例作者 C', coverUrl: 'https://placehold.co/300x400/png?text=Example+3', sourceUrl: 'https://example.com/books/example-3' },
  { id: 'example-4', title: '範例作品 4', subtitle: '範例作者 D', coverUrl: 'https://placehold.co/300x400/png?text=Example+4', sourceUrl: 'https://example.com/books/example-4' },
  { id: 'example-5', title: '範例作品 5', subtitle: '範例作者 E', coverUrl: 'https://placehold.co/300x400/png?text=Example+5', sourceUrl: 'https://example.com/books/example-5' },
  { id: 'example-6', title: '範例作品 6', subtitle: '範例作者 F', coverUrl: 'https://placehold.co/300x400/png?text=Example+6', sourceUrl: 'https://example.com/books/example-6' }
];

function demoCatalog(query) {
  const items = query ? DEMO_ITEMS.filter(function (item) {
    return item.title.indexOf(query) !== -1 || item.subtitle.indexOf(query) !== -1;
  }) : DEMO_ITEMS;
  return mapCatalogPage({ items: items, hasMore: false });
}

function demoBook(id) {
  const item = DEMO_ITEMS.filter(function (entry) { return entry.id === String(id); })[0] || DEMO_ITEMS[0];
  return mapBook({
    id: item.id,
    title: item.title,
    subtitle: item.subtitle,
    summary: '這是範例簡介，用來確認插件列表、詳情與章節頁面的顯示格式。',
    coverUrl: item.coverUrl,
    tags: ['範例', 'Demo'],
    sourceUrl: item.sourceUrl,
    downloadUrl: null,
    chapters: [
      {
        id: 'chapter-1',
        title: '第 1 話',
        subtitle: '範例章節',
        coverUrl: item.coverUrl,
        pages: [
          { url: 'https://placehold.co/800x1200/png?text=Page+1' },
          { url: 'https://placehold.co/800x1200/png?text=Page+2' },
          { url: 'https://placehold.co/800x1200/png?text=Page+3' }
        ]
      },
      {
        id: 'chapter-2',
        title: '第 2 話',
        subtitle: '範例章節',
        coverUrl: item.coverUrl,
        pages: [
          { url: 'https://placehold.co/800x1200/png?text=Page+4' },
          { url: 'https://placehold.co/800x1200/png?text=Page+5' }
        ]
      }
    ]
  });
}

async function fetchCatalog(category, page) {
  if (isDemoMode()) return demoCatalog();
  const url = site.apiUrl(site.endpoint('catalog'), {
    category: category,
    page: page,
    pageSize: site.config.pageSize
  });
  return mapCatalogPage(await requestJson(url));
}

async function fetchSearch(query, page) {
  if (isDemoMode()) return demoCatalog(query);
  const url = site.apiUrl(site.endpoint('search'), {
    q: query,
    page: page,
    pageSize: site.config.pageSize
  });
  return mapCatalogPage(await requestJson(url));
}

async function fetchBook(id) {
  if (isDemoMode()) return demoBook(id);
  const url = site.apiUrl(site.endpoint('book', { id: id }));
  return mapBook(await requestJson(url));
}

module.exports = fetchBook;
module.exports.fetchCatalog = fetchCatalog;
module.exports.fetchSearch = fetchSearch;
module.exports.fetchBook = fetchBook;
module.exports._test = {
  mapCatalogItem: mapCatalogItem,
  mapCatalogPage: mapCatalogPage,
  mapBook: mapBook
};
