'use strict';

const fetchBook = require('./book_fetch');
const config = require('./source.config');

class BookController extends Controller {
  get bookInfo() {
    return {
      key: this.bookId,
      title: this.data.title,
      subtitle: this.data.subtitle,
      picture: this.data.picture,
      page: 'book',
      data: {
        id: this.bookId,
        link: this.bookId,
        title: this.data.title,
        subtitle: this.data.subtitle,
        summary: this.data.summary,
        picture: this.data.picture,
        tags: this.data.tags,
        sourceUrl: this.data.sourceUrl
      }
    };
  }

  load(data) {
    this.bookId = String(data.id || data.link);
    this.selected = [];
    this.data = {
      title: data.title || 'Untitled',
      subtitle: data.subtitle || '',
      summary: data.summary || '',
      picture: data.picture || null,
      pictureHeaders: data.pictureHeaders || null,
      tags: data.tags && data.tags.length ? data.tags : null,
      sourceUrl: data.sourceUrl || null,
      downloadUrl: data.downloadUrl || null,
      list: [],
      loading: false,
      editing: false,
      reverse: localStorage.reverse !== 'false',
      last: null
    };

    if (typeof this.addHistory === 'function') this.addHistory(this.bookInfo);
    if (typeof FavoritesManager !== 'undefined' &&
        typeof FavoritesManager.clearNew === 'function') {
      FavoritesManager.clearNew(this.bookId);
    }

    const cached = this.readCache();
    if (cached) this.applyBook(cached);
    this.data.last = this.getLast();

    if (!cached || Date.now() - (cached.time || 0) > config.cacheTtlMs) {
      this.reload();
    }
  }

  readCache() {
    try {
      const raw = localStorage['book:' + this.bookId];
      const cached = raw ? JSON.parse(raw) : null;
      return cached && Array.isArray(cached.list) ? cached : null;
    } catch (error) {
      return null;
    }
  }

  applyBook(book) {
    this.data.title = book.title;
    this.data.subtitle = book.subtitle;
    this.data.summary = book.summary;
    this.data.picture = book.picture;
    this.data.pictureHeaders = book.pictureHeaders;
    this.data.tags = book.tags && book.tags.length ? book.tags : null;
    this.data.sourceUrl = book.sourceUrl;
    this.data.downloadUrl = book.downloadUrl;
    this.data.list = book.list;
  }

  onRefresh() {
    this.reload();
  }

  onBackPressed() {
    this.navigateBack(null);
  }

  async reload() {
    this.setState(() => { this.data.loading = true; });
    try {
      const book = await fetchBook(this.bookId);
      book.time = Date.now();
      localStorage['book:' + this.bookId] = JSON.stringify(book);
      this.setState(() => {
        this.applyBook(book);
        this.data.loading = false;
        this.data.last = this.getLast();
      });
    } catch (error) {
      this.setState(() => { this.data.loading = false; });
      showToast(String(error));
    }
  }

  onArchivePressed() {
    if (this.data.downloadUrl) this.openBrowser(this.data.downloadUrl);
  }

  onSourcePressed() {
    if (this.data.sourceUrl) this.openBrowser(this.data.sourceUrl);
  }

  onFavoritePressed() {
    this.setState(() => {
      if (this.isFavorite()) {
        FavoritesManager.remove(this.bookId);
      } else {
        const latest = this.data.list[this.data.list.length - 1];
        this.addFavorite(this.bookInfo, latest ? {
          title: latest.title,
          key: latest.link
        } : null);
      }
    });
  }

  onDownloadPressed() {
    this.setState(() => { this.data.editing = true; });
  }

  onClearPressed() {
    this.selected = [];
    this.setState(() => { this.data.editing = false; });
  }

  onCheckPressed() {
    const downloads = this.selected.map((index) => {
      const chapter = this.data.list[index];
      return {
        key: chapter.link,
        title: this.data.title,
        link: this.bookId,
        picture: this.data.picture,
        subtitle: chapter.title,
        data: chapter
      };
    });
    if (downloads.length) this.addDownload(downloads);
    this.selected = [];
    this.setState(() => { this.data.editing = false; });
  }

  async onPressed(index) {
    if (this.data.editing) {
      this.setState(() => {
        const position = this.selected.indexOf(index);
        if (position >= 0) this.selected.splice(position, 1);
        else this.selected.push(index);
      });
      return;
    }
    await this.openBook({
      key: this.bookId,
      list: this.data.list,
      index: index
    });
    this.setState(() => { this.data.last = this.getLast(); });
  }

  onOrderSelected(value) {
    this.setState(() => {
      this.data.reverse = Boolean(value);
      localStorage.reverse = String(this.data.reverse);
    });
  }

  async onTagPressed(tag) {
    if (tag) await this.navigateTo('search', { data: { query: String(tag) } });
  }

  isSelected(index) {
    return this.selected.indexOf(index) >= 0;
  }

  isDownloaded(index) {
    const chapter = this.data.list[index];
    return Boolean(chapter && typeof DownloadManager !== 'undefined' &&
      DownloadManager.exist(chapter.link));
  }

  isFavorite() {
    return typeof FavoritesManager !== 'undefined' &&
      FavoritesManager.exist(this.bookId);
  }

  getLast() {
    if (typeof this.getLastKey !== 'function') return null;
    const key = this.getLastKey(this.bookId);
    const chapter = this.data.list.find(function (item) { return item.link === key; });
    return chapter ? chapter.title : null;
  }
}

module.exports = BookController;
