'use strict';

const config = require('./source.config');

const MAX_CONCURRENT_REQUESTS = 2;
const MIN_REQUEST_INTERVAL_MS = 250;
const MAX_ATTEMPTS = 3;

let activeRequests = 0;
let nextRequestAt = 0;
const waiting = [];

function sleep(ms) {
  return new Promise(function (resolve) { setTimeout(resolve, ms); });
}

function acquire() {
  if (activeRequests < MAX_CONCURRENT_REQUESTS) {
    activeRequests += 1;
    return Promise.resolve();
  }
  return new Promise(function (resolve) { waiting.push(resolve); });
}

function release() {
  const next = waiting.shift();
  if (next) next();
  else activeRequests -= 1;
}

async function waitForSlot() {
  while (true) {
    const delay = nextRequestAt - Date.now();
    if (delay <= 0) {
      nextRequestAt = Date.now() + MIN_REQUEST_INTERVAL_MS;
      return;
    }
    await sleep(delay);
  }
}

function retryDelayMs(response, attempt) {
  let retryAfter = null;
  if (response.headers && typeof response.headers.get === 'function') {
    retryAfter = response.headers.get('Retry-After');
  }
  const seconds = Number(retryAfter);
  if (retryAfter && !Number.isNaN(seconds)) {
    return Math.max(1000, seconds * 1000);
  }
  const date = retryAfter ? Date.parse(retryAfter) : NaN;
  if (!Number.isNaN(date)) return Math.max(1000, date - Date.now());
  return Math.min(15000, 1000 * Math.pow(2, attempt));
}

async function requestJson(url, options) {
  await acquire();
  try {
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
      await waitForSlot();
      const response = await fetch(url, Object.assign({}, options || {}, {
        headers: Object.assign({}, config.headers, (options && options.headers) || {})
      }));
      const text = await response.text();

      if ((response.status === 429 || response.status === 503) &&
          attempt < MAX_ATTEMPTS - 1) {
        const delay = retryDelayMs(response, attempt);
        nextRequestAt = Math.max(nextRequestAt, Date.now() + delay);
        await sleep(delay);
        continue;
      }
      if (response.status < 200 || response.status >= 300) {
        throw new Error('API request failed: HTTP ' + response.status + ' ' + url);
      }
      try {
        return text ? JSON.parse(text) : null;
      } catch (error) {
        throw new Error('API did not return valid JSON: ' + url);
      }
    }
    throw new Error('API request failed after retries: ' + url);
  } finally {
    release();
  }
}

module.exports = requestJson;
module.exports._test = { retryDelayMs: retryDelayMs };
