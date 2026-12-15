'use strict';

class SubtabsController extends Controller {
  load(data) {
    this.data = { tabs: (data && data.subtabs) || [] };
  }
}

module.exports = SubtabsController;
