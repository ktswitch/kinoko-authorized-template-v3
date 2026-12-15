'use strict';

const api = require('./book_fetch');

const HISTORY_KEY = 'search-history';
const HISTORY_LIMIT = 20;

class SearchController extends Controller {
  load(data) {
    this.page = 1;
    this.query = '';
    this.data = {
      text: '',
      list: [],
      hints: this.readHistory(),
      loading: false,
      hasMore: false,
      focus: false
    };
    if (data && data.query) {
      this.data.text = String(data.query);
      this.runSearch(String(data.query));
    }
  }

  readHistory() {
    try {
      const value = JSON.parse(localStorage[HISTORY_KEY] || '[]');
      return Array.isArray(value) ? value.filter(function (item) {
        return typeof item === 'string';
      }) : [];
    } catch (error) {
      return [];
    }
  }

  saveHistory(query) {
    const history = [query].concat(this.readHistory().filter(function (item) {
      return item !== query;
    })).slice(0, HISTORY_LIMIT);
    localStorage[HISTORY_KEY] = JSON.stringify(history);
    this.data.hints = history;
  }

  onSearchClicked() {
    if (this.data.text) this.runSearch(this.data.text);
  }

  onTextChange(text) {
    this.data.text = text;
  }

  onTextFocus() {
    this.setState(() => { this.data.focus = true; });
  }

  onTextBlur() {
    this.setState(() => { this.data.focus = false; });
  }

  onTextSubmit(text) {
    this.runSearch(text);
  }

  onHintPressed(index) {
    const query = this.data.hints[index];
    if (!query) return;
    this.setState(() => {
      this.data.text = query;
      this.data.focus = false;
    });
    this.runSearch(query);
  }

  async onPressed(index) {
    const item = this.data.list[index];
    if (item) await this.navigateTo('book', { data: item });
  }

  onRefresh() {
    if (this.query) this.runSearch(this.query);
  }

  async runSearch(query) {
    const value = String(query || '').trim();
    if (!value) return;
    this.query = value;
    this.page = 1;
    this.saveHistory(value);
    this.setState(() => {
      this.data.loading = true;
      this.data.focus = false;
    });
    try {
      const result = await api.fetchSearch(value, 1);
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
    if (!this.query || this.data.loading || !this.data.hasMore) return;
    this.setState(() => { this.data.loading = true; });
    try {
      const nextPage = this.page + 1;
      const result = await api.fetchSearch(this.query, nextPage);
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

module.exports = SearchController;
