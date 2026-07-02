const {
  VERSION,
  JIA_ZI_60,
  YANG_STEMS,
  HOUR_BRANCH_MIDPOINT,
  APPROX_JIE_DATES
} = require('./constants.js');

function mod(n, m) {
  return ((n % m) + m) % m;
}

function getLuckDirection(gender, yearStem) {
  const isYangYear = YANG_STEMS.indexOf(yearStem) !== -1;
  if (gender === 'male' && isYangYear) return 'forward';
  if (gender === 'female' && !isYangYear) return 'forward';
  return 'backward';
}

function getFirstDaYun(monthPillar, direction) {
  const monthIndex = JIA_ZI_60.indexOf(monthPillar);
  if (monthIndex < 0) throw new Error('Invalid month pillar');
  if (direction === 'forward') return JIA_ZI_60[(monthIndex + 1) % 60];
  return JIA_ZI_60[(monthIndex - 1 + 60) % 60];
}

function utcTime(year, month, day, hour, minute) {
  return Date.UTC(year, month - 1, day, hour || 0, minute || 0, 0, 0);
}

function parseBirthTimeMs(birthDate, birthHourBranch) {
  const parts = birthDate.split('-').map(v => parseInt(v, 10));
  const midpoint = HOUR_BRANCH_MIDPOINT[birthHourBranch] || '00:00';
  const timeParts = midpoint.split(':').map(v => parseInt(v, 10));
  return utcTime(parts[0], parts[1], parts[2], timeParts[0], timeParts[1]);
}

function buildJieCandidates(year) {
  const candidates = [];
  [year - 1, year, year + 1].forEach(y => {
    APPROX_JIE_DATES.forEach(item => {
      candidates.push({
        name: item.name,
        time: utcTime(y, item.month, item.day, 12, 0)
      });
    });
  });
  candidates.sort((a, b) => a.time - b.time);
  return candidates;
}

function calculateStartAge(birthDate, birthHourBranch, direction) {
  const birthYear = Number(birthDate.slice(0, 4));
  const birthTime = parseBirthTimeMs(birthDate, birthHourBranch);
  const candidates = buildJieCandidates(birthYear);
  const target = direction === 'forward'
    ? candidates.find(item => item.time > birthTime)
    : candidates.slice().reverse().find(item => item.time < birthTime);
  if (!target) throw new Error('Cannot locate target jie');

  const daysDiff = Math.abs(target.time - birthTime) / 86400000;
  const startAgeDecimal = Number((daysDiff / 3).toFixed(4));
  const startAge = Math.max(1, Math.round(startAgeDecimal));
  return {
    startAge,
    startAgeDecimal,
    targetJie: target.name,
    daysDiff: Number(daysDiff.toFixed(4))
  };
}

function buildDaYunCycles(firstDaYun, direction, startAge, count) {
  const firstIndex = JIA_ZI_60.indexOf(firstDaYun);
  if (firstIndex < 0) throw new Error('Invalid first DaYun');
  return Array.from({ length: count || 12 }).map((_, i) => {
    const pillarIndex = direction === 'forward'
      ? (firstIndex + i) % 60
      : mod(firstIndex - i, 60);
    return {
      index: i + 1,
      pillar: JIA_ZI_60[pillarIndex],
      startAge: startAge + i * 10,
      endAge: startAge + i * 10 + 9
    };
  });
}

function calculateLuck(normalized) {
  const yearStem = normalized.pillars.year.charAt(0);
  const direction = getLuckDirection(normalized.gender, yearStem);
  const firstDaYun = getFirstDaYun(normalized.pillars.month, direction);
  const start = calculateStartAge(normalized.birthDate, normalized.birthHourBranch, direction);
  return {
    version: VERSION.luck,
    direction,
    startAge: start.startAge,
    startAgeDecimal: start.startAgeDecimal,
    firstDaYun,
    cycles: buildDaYunCycles(firstDaYun, direction, start.startAge, 12),
    targetJie: start.targetJie,
    daysDiff: start.daysDiff
  };
}

function getCurrentDaYun(age, luck) {
  if (age < luck.startAge) return { pillar: '未起运', branch: null };
  const cycle = luck.cycles.find(item => age >= item.startAge && age <= item.endAge);
  return cycle ? { pillar: cycle.pillar, branch: cycle.pillar.charAt(1) } : { pillar: '未起运', branch: null };
}

function getLiuNianGanZhi(year) {
  return JIA_ZI_60[mod(year - 1984, 60)];
}

module.exports = {
  getLuckDirection,
  getFirstDaYun,
  buildDaYunCycles,
  calculateLuck,
  getCurrentDaYun,
  getLiuNianGanZhi
};
