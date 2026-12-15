'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const config = require('../source.config');
config.baseUrl = 'https://api.test/v1';

const site = require('../site');
const api = require('../book_fetch');
const network = require('../network');
const cleanText = require('../text');

test('apiUrl encodes query parameters', function () {
  assert.equal(
    site.apiUrl('/search', { q: 'a b&c', page: 2, empty: '' }),
    'https://api.test/v1/search?q=a%20b%26c&page=2'
  );
});

test('catalog adapter produces KINOKO list items', function () {
  const result = api._test.mapCatalogPage({
    hasMore: true,
    items: [{
      id: 42,
      title: '  Example   Book ',
      subtitle: ' Author ',
      coverUrl: '/covers/42.jpg'
    }]
  });

  assert.equal(result.hasMore, true);
  assert.deepEqual(result.items[0], {
    id: '42',
    link: '42',
    title: 'Example Book',
    subtitle: 'Author',
    picture: 'https://api.test/covers/42.jpg',
    pictureHeaders: null,
    sourceUrl: null
  });
});

test('book adapter produces chapters and pages', function () {
  const book = api._test.mapBook({
    id: 'book-1',
    title: 'Example',
    coverUrl: 'covers/book-1.jpg',
    tags: [' tag '],
    chapters: [{
      id: 'chapter-1',
      title: 'Chapter 1',
      pages: ['pages/001.jpg', { url: 'https://cdn.test/002.jpg' }]
    }]
  });

  assert.equal(book.picture, 'https://api.test/v1/covers/book-1.jpg');
  assert.deepEqual(book.tags, ['tag']);
  assert.equal(book.list[0].link, 'book-1:chapter-1');
  assert.equal(book.list[0].pages[0].url, 'https://api.test/v1/pages/001.jpg');
  assert.equal(book.list[0].pages[1].url, 'https://cdn.test/002.jpg');
});

test('retry delay honors Retry-After seconds', function () {
  const response = {
    headers: {
      get: function (name) { return name === 'Retry-After' ? '3' : null; }
    }
  };
  assert.equal(network._test.retryDelayMs(response, 0), 3000);
});

test('cleanText normalizes whitespace', function () {
  assert.equal(cleanText(' a\n  b\tc '), 'a b c');
  assert.equal(cleanText(null), '');
});
