'use strict';

const api = require('./book_fetch');
const config = require('./source.config');

class MainController extends Controller {
  load(data) {
    this.id = data.id;
    this.category = data.category;
    this.page = 1;

    const cached = this.readCache();
    this.data = {
      list: cached ? cached.items : [],
      loading: false,
      hasMore: cached ? cached.hasMore : true
    };

    if (!cached || Date.now() - cached.time > config.cacheTtlMs) {
      this.reload();
    }
  }

  readCache() {
    try {
      const raw = localStorage['catalog:' + this.id];
      const cached = raw ? JSON.parse(raw) : null;
      return cached && Array.isArray(cached.items) ? cached : null;
    } catch (error) {
      return null;
    }
  }

  writeCache(items, hasMore) {
    localStorage['catalog:' + this.id] = JSON.stringify({
      time: Date.now(),
      items: items,
      hasMore: hasMore
    });
  }

  async onPressed(index) {
    const item = this.data.list[index];
    if (item) await this.navigateTo('book', { data: item });
  }

  onRefresh() {
    this.reload();
  }

  async reload() {
    this.setState(() => { this.data.loading = true; });
    try {
      const result = await api.fetchCatalog(this.category, 1);
      this.page = 1;
      this.writeCache(result.items, result.hasMore);
      this.setState(() => {
        this.data.list = result.items;
        this.data.hasMore = result.hasMore;
        this.data.loading = false;
      });
    } catch (error) {
      this.setState(() => { this.data.loading = false; });
      showToast(String(error));
    }
  }

  async onLoadMore() {
    if (this.data.loading || !this.data.hasMore) return;
    this.setState(() => { this.data.loading = true; });
    try {
      const nextPage = this.page + 1;
      const result = await api.fetchCatalog(this.category, nextPage);
      this.page = nextPage;
      this.setState(() => {
        this.data.list = this.data.list.concat(result.items);
        this.data.hasMore = result.hasMore;
        this.data.loading = false;
      });
    } catch (error) {
      this.setState(() => { this.data.loading = false; });
      showToast(String(error));
    }
  }
}

module.exports = MainController;
