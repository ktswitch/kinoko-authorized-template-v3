'use strict';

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

async function fetchCatalog(category, page) {
  const url = site.apiUrl(site.endpoint('catalog'), {
    category: category,
    page: page,
    pageSize: site.config.pageSize
  });
  return mapCatalogPage(await requestJson(url));
}

async function fetchSearch(query, page) {
  const url = site.apiUrl(site.endpoint('search'), {
    q: query,
    page: page,
    pageSize: site.config.pageSize
  });
  return mapCatalogPage(await requestJson(url));
}

async function fetchBook(id) {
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
