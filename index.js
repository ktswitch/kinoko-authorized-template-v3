const config = require('./source_config');

class IndexController extends Controller {
  load() {
    this.data = { tabs: config.tabs };
  }
}

module.exports = IndexController;
