'use strict';

/**
 * The only file that should normally need source-specific values.
 *
 * Point baseUrl at an API you own or are explicitly authorized to use.
 * The template deliberately talks to a JSON API instead of scraping HTML.
 */
module.exports = {
  // Example: 'https://api.example.com/v1'
  baseUrl: 'https://example.com/api',

  // Sent exactly as configured. Add an API key only through the host app's
  // secure credential mechanism; do not commit secrets to this repository.
  headers: {
    Accept: 'application/json'
  },

  pageSize: 20,
  cacheTtlMs: 30 * 60 * 1000,

  endpoints: {
    catalog: '/catalog',
    search: '/search',
    book: '/books/{id}'
  },

  // A tab either has a category, or subtabs that each have a category.
  tabs: [
    { title: '最新', id: 'latest', category: 'latest' },
    {
      title: '分類',
      subtabs: [
        { title: '分類 A', id: 'category-a', category: 'category-a' },
        { title: '分類 B', id: 'category-b', category: 'category-b' }
      ]
    },
    { title: '熱門', id: 'popular', category: 'popular' }
  ]
};
