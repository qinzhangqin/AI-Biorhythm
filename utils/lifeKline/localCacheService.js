const { VERSION } = require('./constants.js');

const INDEX_KEY = 'lifekline:index';
const MAX_CACHE_RECORDS = 30;

function getWxStorage() {
  if (typeof wx === 'undefined') return null;
  if (!wx.getStorageSync || !wx.setStorageSync) return null;
  return wx;
}

function getCacheKey(inputHash) {
  return `lifekline:kline:${VERSION.scoring}:${inputHash}`;
}

function readIndex(storage) {
  try {
    const index = storage.getStorageSync(INDEX_KEY);
    return index && Array.isArray(index.records) ? index : { records: [] };
  } catch (e) {
    return { records: [] };
  }
}

function writeIndex(storage, index) {
  try {
    storage.setStorageSync(INDEX_KEY, index);
  } catch (e) {}
}

function updateIndex(storage, normalized, inputHash, cacheKey, lastUsedAt) {
  const index = readIndex(storage);
  const records = index.records.filter(item => item.inputHash !== inputHash);
  records.unshift({
    inputHash,
    cacheKey,
    birthDate: normalized.birthDate,
    birthHourBranch: normalized.birthHourBranch,
    city: normalized.birthPlace.city,
    lastUsedAt
  });
  records.sort((a, b) => b.lastUsedAt - a.lastUsedAt);
  const kept = records.slice(0, MAX_CACHE_RECORDS);
  const removed = records.slice(MAX_CACHE_RECORDS);
  removed.forEach(item => {
    try { storage.removeStorageSync(item.cacheKey); } catch (e) {}
  });
  writeIndex(storage, { records: kept });
}

function readCache(inputHash, normalized) {
  const storage = getWxStorage();
  if (!storage) return null;
  const cacheKey = getCacheKey(inputHash);
  try {
    const cached = storage.getStorageSync(cacheKey);
    if (
      cached &&
      cached.cacheVersion === VERSION.cache &&
      cached.scoringVersion === VERSION.scoring &&
      cached.luckVersion === VERSION.luck &&
      cached.inputHash === inputHash
    ) {
      updateIndex(storage, normalized, inputHash, cacheKey, Date.now());
      return cached.data;
    }
  } catch (e) {}
  return null;
}

function writeCache(inputHash, normalized, result) {
  const storage = getWxStorage();
  if (!storage) return;
  const cacheKey = getCacheKey(inputHash);
  const now = Date.now();
  try {
    storage.setStorageSync(cacheKey, {
      cacheVersion: VERSION.cache,
      scoringVersion: VERSION.scoring,
      luckVersion: VERSION.luck,
      inputHash,
      data: result,
      createdAt: now,
      lastUsedAt: now
    });
    updateIndex(storage, normalized, inputHash, cacheKey, now);
  } catch (e) {}
}

module.exports = {
  INDEX_KEY,
  MAX_CACHE_RECORDS,
  getCacheKey,
  readCache,
  writeCache
};
