'use strict';

const fetchBook = require('./book_fetch');

class AuthorizedSourceProcessor extends Processor {
  get key() {
    return String(this.data.link) + ':image-list-v1';
  }

  async load(state) {
    this.loading = true;
    try {
      const pages = this.data.pages;
      if (!Array.isArray(pages) || pages.length === 0) {
        throw new Error('This chapter has no pages from the authorized API');
      }

      const images = [];
      pages.forEach((page, index) => {
        if (!page || !page.url) {
          throw new Error('Invalid page at index ' + (index + 1));
        }
        images.push({
          url: page.url,
          headers: page.headers || undefined
        });
        // Publish incrementally so the reader can start before the
        // complete list has been prepared.
        this.setData(images.slice());
      });
      this.save(true, state);
    } catch (error) {
      showToast(String(error));
    } finally {
      this.loading = false;
    }
  }

  unload() {}

  async checkNew() {
    const book = await fetchBook(this.data.bookId || this.data.link);
    const latest = book.list[book.list.length - 1];
    if (!latest) return null;
    return { title: latest.title, key: latest.link };
  }
}

module.exports = AuthorizedSourceProcessor;
