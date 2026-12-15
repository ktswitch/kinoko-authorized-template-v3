'use strict';

const config = require('./source.config');

class IndexController extends Controller {
  load() {
    this.data = { tabs: config.tabs };
  }
}

module.exports = IndexController;
