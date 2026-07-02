const {
  computeBazi,
  calculateAges,
  parseShichenToZhiIndex,
  DI_ZHI
} = require('./BaziCalculator.js');
const { normalizeLifeKLineInput, getInputHash, normalizeGender } = require('./lifeKline/inputNormalizeService.js');
const { calculateLuck } = require('./lifeKline/luckService.js');
const { calculateKLine, round1 } = require('./lifeKline/klineScoringService.js');
const { readCache, writeCache } = require('./lifeKline/localCacheService.js');
const { VERSION } = require('./lifeKline/constants.js');

function getOrCreateLifeKLine(input) {
  const normalized = normalizeLifeKLineInput(input);
  const inputHash = getInputHash(normalized.normalizedInput);
  const cached = readCache(inputHash, normalized);
  if (cached) return cached;
  const luck = calculateLuck(normalized);
  const result = calculateKLine(normalized, luck, inputHash);
  writeCache(inputHash, normalized, result);
  return result;
}

function pillarToText(pillar) {
  return pillar && pillar.ganZhi ? pillar.ganZhi : '';
}

function inferBirthHourBranch(birthTime, bazi) {
  if (bazi && bazi.pillars && bazi.pillars.hour && bazi.pillars.hour.zhi) {
    return bazi.pillars.hour.zhi;
  }
  const index = parseShichenToZhiIndex(birthTime);
  return index >= 0 ? DI_ZHI[index] : '';
}

function buildInputFromLegacy(birthDate, options) {
  const opts = options || {};
  const bazi = opts.bazi || computeBazi(birthDate, opts.birthTime || '');
  if (!bazi || !bazi.valid || !bazi.pillars || !bazi.pillars.hour) return null;
  const birthHourBranch = opts.birthHourBranch || inferBirthHourBranch(opts.birthTime || '', bazi);
  if (!birthHourBranch) return null;

  return {
    gender: normalizeGender(opts.gender),
    birthDate,
    birthHourBranch,
    birthPlace: {
      city: opts.birthCity || opts.city || opts.birthPlace || '',
      longitude: Number(opts.longitude || 0),
      latitude: Number(opts.latitude || 0)
    },
    pillars: {
      year: pillarToText(bazi.pillars.year),
      month: pillarToText(bazi.pillars.month),
      day: pillarToText(bazi.pillars.day),
      hour: pillarToText(bazi.pillars.hour)
    }
  };
}

function clampAge(age) {
  return Math.max(1, Math.min(100, age));
}

function getWindowPoints(fullPoints, centerAge, pastYears, futureYears) {
  const startAge = clampAge(centerAge - pastYears);
  const endAge = clampAge(centerAge + futureYears);
  return fullPoints.filter(point => point.age >= startAge && point.age <= endAge);
}

function movingAverage(fullPoints, age, size) {
  const startAge = Math.max(1, age - size + 1);
  const points = fullPoints.filter(point => point.age >= startAge && point.age <= age);
  if (!points.length) return 0;
  return round1(points.reduce((sum, point) => sum + point.score, 0) / points.length);
}

function buildDisplayKline(result, birthDate, options) {
  const opts = options || {};
  const today = opts.today instanceof Date ? opts.today : new Date();
  const ages = calculateAges(birthDate, today);
  if (!ages) return null;
  const currentAge = ages.currentAge;
  const nominalAge = ages.nominalAge;
  const centerAge = clampAge(nominalAge);
  const pastYears = typeof opts.pastYears === 'number' ? opts.pastYears : 5;
  const futureYears = typeof opts.futureYears === 'number' ? opts.futureYears : 10;
  const points = getWindowPoints(result.chartPoints, centerAge, pastYears, futureYears);
  const todayIndex = Math.max(0, points.findIndex(point => point.age === centerAge));
  const currentPoint = points[todayIndex] || null;
  const currentTrend = currentPoint && currentPoint.close >= currentPoint.open ? '上行' : '下行';
  const currentFortune = currentPoint ? currentPoint.score : 0;
  const categories = points.map(point => point.age + '岁');
  const candleData = points.map(point => [point.open, point.close, point.low, point.high]);
  const maData = points.map(point => movingAverage(result.chartPoints, point.age, 3));

  return {
    categories,
    series: [{ name: '人生K线', data: candleData }],
    maData,
    points,
    todayIndex,
    currentPoint,
    currentAge,
    nominalAge,
    ageUpdatedAt: Date.now(),
    currentFortune,
    currentTrend,
    daYunInfo: result.luck,
    startAge: points.length ? points[0].age : centerAge,
    endAge: points.length ? points[points.length - 1].age : centerAge,
    fullResult: result,
    summary:
      `当前周岁 ${currentAge} 岁，命理虚岁 ${nominalAge} 岁，本年固定评分 ${currentFortune} 分，走势${currentTrend}。` +
      `图中展示当前前 5 年、后 10 年的人生 K 线，算法版本 ${VERSION.scoring}。`
  };
}

function computeLifeKline(birthDate, options) {
  if (!birthDate || typeof birthDate !== 'string') return null;
  const input = buildInputFromLegacy(birthDate, options || {});
  if (!input) return null;
  const result = getOrCreateLifeKLine(input);
  return buildDisplayKline(result, birthDate, options || {});
}

module.exports = {
  computeLifeKline,
  getOrCreateLifeKLine,
  buildInputFromLegacy,
  VERSION
};
