const TIAN_GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const DI_ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const SHENG_XIAO = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];

const GAN_WUXING = {
  '甲': '木', '乙': '木', '丙': '火', '丁': '火', '戊': '土',
  '己': '土', '庚': '金', '辛': '金', '壬': '水', '癸': '水'
};

const ZHI_WUXING = {
  '子': '水', '丑': '土', '寅': '木', '卯': '木', '辰': '土', '巳': '火',
  '午': '火', '未': '土', '申': '金', '酉': '金', '戌': '土', '亥': '水'
};

const GAN_YINYANG = {
  '甲': '阳', '乙': '阴', '丙': '阳', '丁': '阴', '戊': '阳',
  '己': '阴', '庚': '阳', '辛': '阴', '壬': '阳', '癸': '阴'
};

const WUXING_COLOR = {
  '金': '#FFB300',
  '木': '#43A047',
  '水': '#1E88E5',
  '火': '#E53935',
  '土': '#8D6E63'
};

// 月柱取十二节令，不取中气。C 值为常用节气日期近似表，适合本地排盘预估。
const JIE_BOUNDARIES = [
  { key: 'xiaohan', name: '小寒', month: 1, zhiIndex: 1, c20: 6.11, c21: 5.405 },
  { key: 'lichun', name: '立春', month: 2, zhiIndex: 2, c20: 4.6295, c21: 3.87 },
  { key: 'jingzhe', name: '惊蛰', month: 3, zhiIndex: 3, c20: 6.3826, c21: 5.63 },
  { key: 'qingming', name: '清明', month: 4, zhiIndex: 4, c20: 5.59, c21: 4.81 },
  { key: 'lixia', name: '立夏', month: 5, zhiIndex: 5, c20: 6.318, c21: 5.52 },
  { key: 'mangzhong', name: '芒种', month: 6, zhiIndex: 6, c20: 6.5, c21: 5.678 },
  { key: 'xiaoshu', name: '小暑', month: 7, zhiIndex: 7, c20: 7.928, c21: 7.108 },
  { key: 'liqiu', name: '立秋', month: 8, zhiIndex: 8, c20: 8.35, c21: 7.5 },
  { key: 'bailu', name: '白露', month: 9, zhiIndex: 9, c20: 8.44, c21: 7.646 },
  { key: 'hanlu', name: '寒露', month: 10, zhiIndex: 10, c20: 9.098, c21: 8.318 },
  { key: 'lidong', name: '立冬', month: 11, zhiIndex: 11, c20: 8.218, c21: 7.438 },
  { key: 'daxue', name: '大雪', month: 12, zhiIndex: 0, c20: 8.218, c21: 7.18 }
];

const DAY_BASE = {
  date: '2000-01-01',
  jzIndex: 54
};

function parseBirthDate(birthDate) {
  if (!birthDate || typeof birthDate !== 'string') return null;
  const parts = birthDate.split(/[-/.]/).map(s => parseInt(s, 10));
  if (parts.length < 3 || parts.some(isNaN)) return null;
  const [year, month, day] = parts;
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return { year, month, day, date };
}

function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function birthdayDateInYear(year, birthMonth, birthDay) {
  const day = birthMonth === 2 && birthDay === 29 && !isLeapYear(year) ? 28 : birthDay;
  return new Date(year, birthMonth - 1, day);
}

function normalizeLocalDate(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function calculateAges(birthDate, today) {
  const parsed = parseBirthDate(birthDate);
  if (!parsed) return null;

  const now = today instanceof Date ? today : new Date();
  const localToday = normalizeLocalDate(now);
  let currentAge = localToday.getFullYear() - parsed.year;
  const thisYearBirthday = birthdayDateInYear(localToday.getFullYear(), parsed.month, parsed.day);
  if (localToday.getTime() < thisYearBirthday.getTime()) currentAge -= 1;
  if (currentAge < 0) currentAge = 0;

  return {
    currentAge,
    nominalAge: localToday.getFullYear() - parsed.year + 1,
    today: localToday,
    birth: parsed.date
  };
}

function hourToZhiIndex(hour24) {
  return Math.floor(((hour24 + 1) % 24) / 2);
}

function parseShichenToZhiIndex(birthTime) {
  if (!birthTime || typeof birthTime !== 'string') return -1;
  const t = birthTime.trim();
  if (!t || t.indexOf('未知') !== -1 || t.indexOf('不确定') !== -1) return -1;

  for (let i = 0; i < DI_ZHI.length; i++) {
    if (t.indexOf(DI_ZHI[i] + '时') !== -1 || t === DI_ZHI[i] || t.indexOf(DI_ZHI[i]) === 0) return i;
  }

  const m = t.match(/(\d{1,2})\s*[:：]/);
  if (m) {
    const h = parseInt(m[1], 10);
    if (!isNaN(h) && h >= 0 && h <= 23) return hourToZhiIndex(h);
  }
  return -1;
}

function getMonthGanStart(yearGanIndex) {
  const startMap = [2, 4, 6, 8, 0];
  return startMap[yearGanIndex % 5];
}

function getHourGanStart(dayGanIndex) {
  const startMap = [0, 2, 4, 6, 8];
  return startMap[dayGanIndex % 5];
}

function getMonthOrderFromZhi(monthZhiIndex) {
  return ((monthZhiIndex - 2 + 12) % 12) + 1;
}

function toLocalMidnight(y, m, d) {
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

function mod(n, m) {
  return ((n % m) + m) % m;
}

function diffDays(fromDate, toDate) {
  const base = Date.UTC(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
  const target = Date.UTC(toDate.getFullYear(), toDate.getMonth(), toDate.getDate());
  return Math.floor((target - base) / 86400000);
}

function solarTermDay(year, boundary) {
  const y = year % 100;
  const c = year >= 2000 ? boundary.c21 : boundary.c20;
  return Math.floor(y * 0.2422 + c) - Math.floor((y - 1) / 4);
}

function solarTermDate(year, boundary) {
  const day = solarTermDay(year, boundary);
  return new Date(year, boundary.month - 1, day);
}

function getJieBoundariesForYear(year) {
  return JIE_BOUNDARIES.map(boundary => ({
    key: boundary.key,
    name: boundary.name,
    zhiIndex: boundary.zhiIndex,
    date: solarTermDate(year, boundary)
  }));
}

function getLichunDate(year) {
  const lichun = JIE_BOUNDARIES.find(item => item.key === 'lichun');
  return solarTermDate(year, lichun);
}

function getBaziYear(gYear, birthDate) {
  const lichun = getLichunDate(gYear);
  return birthDate.getTime() < lichun.getTime() ? gYear - 1 : gYear;
}

function getMonthBoundary(birthDate) {
  const year = birthDate.getFullYear();
  const candidates = getJieBoundariesForYear(year - 1)
    .concat(getJieBoundariesForYear(year))
    .concat(getJieBoundariesForYear(year + 1))
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  let current = candidates[0];
  let next = candidates[candidates.length - 1];
  for (let i = 0; i < candidates.length; i++) {
    if (candidates[i].date.getTime() <= birthDate.getTime()) {
      current = candidates[i];
      next = candidates[i + 1] || candidates[i];
    } else {
      next = candidates[i];
      break;
    }
  }
  return { current, next, candidates };
}

function ganZhiByIndex(jzIndex) {
  const n = mod(jzIndex, 60);
  return {
    gan: TIAN_GAN[n % 10],
    zhi: DI_ZHI[n % 12],
    ganIndex: n % 10,
    zhiIndex: n % 12,
    ganZhi: TIAN_GAN[n % 10] + DI_ZHI[n % 12]
  };
}

function getGanZhiIndex(ganZhi) {
  if (!ganZhi || typeof ganZhi !== 'string' || ganZhi.length < 2) return -1;
  const gan = ganZhi.charAt(0);
  const zhi = ganZhi.charAt(1);
  for (let i = 0; i < 60; i++) {
    if (TIAN_GAN[i % 10] === gan && DI_ZHI[i % 12] === zhi) return i;
  }
  return -1;
}

function makePillar(ganIndex, zhiIndex) {
  const gan = TIAN_GAN[((ganIndex % 10) + 10) % 10];
  const zhi = DI_ZHI[((zhiIndex % 12) + 12) % 12];
  return {
    gan,
    zhi,
    ganZhi: gan + zhi,
    ganIndex: ((ganIndex % 10) + 10) % 10,
    zhiIndex: ((zhiIndex % 12) + 12) % 12,
    ganWuxing: GAN_WUXING[gan],
    zhiWuxing: ZHI_WUXING[zhi],
    ganYinYang: GAN_YINYANG[gan],
    ganColor: WUXING_COLOR[GAN_WUXING[gan]],
    zhiColor: WUXING_COLOR[ZHI_WUXING[zhi]]
  };
}

function computeBazi(birthDate, birthTime) {
  const parsed = parseBirthDate(birthDate);
  if (!parsed) return null;
  const { year: gy, month: gm, day: gd, date: targetDate } = parsed;

  const baziYear = getBaziYear(gy, targetDate);
  const yearJz = ((baziYear - 1984) % 60 + 60) % 60;
  const yearGanIndex = yearJz % 10;
  const yearZhiIndex = yearJz % 12;
  const yearPillar = makePillar(yearGanIndex, yearZhiIndex);
  const shengXiao = SHENG_XIAO[yearZhiIndex];

  const monthBoundary = getMonthBoundary(targetDate);
  const monthZhiIndex = monthBoundary.current.zhiIndex;
  const monthOrder = getMonthOrderFromZhi(monthZhiIndex);
  const monthGanStart = getMonthGanStart(yearGanIndex);
  const monthGanIndex = (monthGanStart + (monthOrder - 1)) % 10;
  const monthPillar = makePillar(monthGanIndex, monthZhiIndex);

  const baseParts = DAY_BASE.date.split('-').map(s => parseInt(s, 10));
  const baseDate = toLocalMidnight(baseParts[0], baseParts[1], baseParts[2]);
  const dayDelta = diffDays(baseDate, targetDate);
  const dayJz = mod(DAY_BASE.jzIndex + dayDelta, 60);
  const dayGz = ganZhiByIndex(dayJz);
  const dayPillar = makePillar(dayGz.ganIndex, dayGz.zhiIndex);
  const dayMaster = dayGz.gan;
  const dayMasterWuxing = GAN_WUXING[dayMaster];
  const dayMasterYinYang = GAN_YINYANG[dayMaster];

  let hourPillar = null;
  let hourKnown = false;
  const hourZhiIndex = parseShichenToZhiIndex(birthTime);
  if (hourZhiIndex >= 0) {
    hourKnown = true;
    const hourGanStart = getHourGanStart(dayGz.ganIndex);
    const hourGanIndex = (hourGanStart + hourZhiIndex) % 10;
    hourPillar = makePillar(hourGanIndex, hourZhiIndex);
  }

  const wuxingCount = { '金': 0, '木': 0, '水': 0, '火': 0, '土': 0 };
  const collect = (pillar) => {
    if (!pillar) return;
    wuxingCount[pillar.ganWuxing]++;
    wuxingCount[pillar.zhiWuxing]++;
  };
  collect(yearPillar);
  collect(monthPillar);
  collect(dayPillar);
  collect(hourPillar);

  const totalChars = hourKnown ? 8 : 6;
  const wuxingStats = Object.keys(wuxingCount).map(k => ({
    name: k,
    count: wuxingCount[k],
    color: WUXING_COLOR[k],
    percent: totalChars > 0 ? Math.round((wuxingCount[k] / totalChars) * 100) : 0
  }));
  const lacking = wuxingStats.filter(w => w.count === 0).map(w => w.name);

  const baziText =
    `${yearPillar.ganZhi}年 ${monthPillar.ganZhi}月 ${dayPillar.ganZhi}日` +
    (hourKnown ? ` ${hourPillar.ganZhi}时` : ' （时辰未知）');

  const note = hourKnown
    ? `八字四柱齐全，年柱与月柱按节令分界；本月节令为${monthBoundary.current.name}。临近交节时辰仍建议以专业万年历复核。`
    : `未提供出生时辰，仅排年月日三柱；年柱与月柱按节令分界，本月节令为${monthBoundary.current.name}。`;

  return {
    valid: true,
    hourKnown,
    baziYear,
    monthJie: monthBoundary.current.name,
    nextJie: monthBoundary.next.name,
    pillars: {
      year: yearPillar,
      month: monthPillar,
      day: dayPillar,
      hour: hourPillar
    },
    pillarList: [
      { label: '年柱', pillar: yearPillar },
      { label: '月柱', pillar: monthPillar },
      { label: '日柱', pillar: dayPillar },
      { label: '时柱', pillar: hourPillar }
    ],
    shengXiao,
    dayMaster,
    dayMasterWuxing,
    dayMasterYinYang,
    wuxingStats,
    lacking,
    baziText,
    note
  };
}

module.exports = {
  computeBazi,
  TIAN_GAN,
  DI_ZHI,
  SHENG_XIAO,
  GAN_WUXING,
  ZHI_WUXING,
  GAN_YINYANG,
  WUXING_COLOR,
  JIE_BOUNDARIES,
  parseBirthDate,
  calculateAges,
  birthdayDateInYear,
  parseShichenToZhiIndex,
  ganZhiByIndex,
  mod,
  getGanZhiIndex,
  makePillar,
  getMonthBoundary,
  diffDays
};
