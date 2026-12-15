const config = require('./source_config');

function assertConfigured() {
  if (!config.baseUrl || config.baseUrl.indexOf('example.com') !== -1) {
    throw new Error('請先在 source_config.js 設定你有權使用的 API baseUrl');
  }
}

function apiUrl(path, params) {
  assertConfigured();
  const base = config.baseUrl.replace(/\/+$/, '');
  const suffix = path.charAt(0) === '/' ? path : '/' + path;
  const query = [];
  const values = params || {};

  Object.keys(values).forEach(function (key) {
    const value = values[key];
    if (value !== undefined && value !== null && value !== '') {
      query.push(encodeURIComponent(key) + '=' + encodeURIComponent(String(value)));
    }
  });

  return base + suffix + (query.length ? '?' + query.join('&') : '');
}

function endpoint(name, replacements) {
  let path = config.endpoints[name];
  if (!path) throw new Error('Unknown endpoint: ' + name);
  const values = replacements || {};
  Object.keys(values).forEach(function (key) {
    path = path.replace('{' + key + '}', encodeURIComponent(String(values[key])));
  });
  return path;
}

function resolveUrl(value) {
  if (!value) return null;
  if (/^https?:\/\//.test(String(value))) return String(value);
  assertConfigured();
  return new URL(String(value), config.baseUrl.replace(/\/?$/, '/')).toString();
}

module.exports = {
  config: config,
  apiUrl: apiUrl,
  endpoint: endpoint,
  resolveUrl: resolveUrl
};
