/**
 * The only file that should normally need source-specific values.
 *
 * Point baseUrl at an API you own or are explicitly authorized to use.
 * The template deliberately talks to a JSON API instead of scraping HTML.
 */
module.exports = {
  // Example: 'https://api.example.com/v1'
  baseUrl: 'https://example.com/api',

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

  tabs: [
    { title: '人気', id: 'latest', category: 'latest' },
    {
      title: 'ブックマーク',
      subtabs: [
        { title: '分類 A', id: 'category-a', category: 'category-a' },
        { title: '分類 B', id: 'category-b', category: 'category-b' }
      ]
    },
    { title: '履歴', id: 'popular', category: 'popular' }
  ]
};
