const VERSION = {
  luck: 'luck-v0.1.0',
  scoring: 'kline-score-v0.1.0',
  cache: 'cache-v0.1.0'
};

const JIA_ZI_60 = [
  '甲子', '乙丑', '丙寅', '丁卯', '戊辰', '己巳', '庚午', '辛未', '壬申', '癸酉',
  '甲戌', '乙亥', '丙子', '丁丑', '戊寅', '己卯', '庚辰', '辛巳', '壬午', '癸未',
  '甲申', '乙酉', '丙戌', '丁亥', '戊子', '己丑', '庚寅', '辛卯', '壬辰', '癸巳',
  '甲午', '乙未', '丙申', '丁酉', '戊戌', '己亥', '庚子', '辛丑', '壬寅', '癸卯',
  '甲辰', '乙巳', '丙午', '丁未', '戊申', '己酉', '庚戌', '辛亥', '壬子', '癸丑',
  '甲寅', '乙卯', '丙辰', '丁巳', '戊午', '己未', '庚申', '辛酉', '壬戌', '癸亥'
];

const ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water'];

const STEM_ELEMENT = {
  甲: 'wood',
  乙: 'wood',
  丙: 'fire',
  丁: 'fire',
  戊: 'earth',
  己: 'earth',
  庚: 'metal',
  辛: 'metal',
  壬: 'water',
  癸: 'water'
};

const BRANCH_ELEMENT = {
  子: 'water',
  丑: 'earth',
  寅: 'wood',
  卯: 'wood',
  辰: 'earth',
  巳: 'fire',
  午: 'fire',
  未: 'earth',
  申: 'metal',
  酉: 'metal',
  戌: 'earth',
  亥: 'water'
};

const YANG_STEMS = ['甲', '丙', '戊', '庚', '壬'];
const YIN_STEMS = ['乙', '丁', '己', '辛', '癸'];

const STEM_WEIGHTS = {
  yearStem: 1.0,
  monthStem: 1.5,
  dayStem: 0,
  hourStem: 1.0
};

const BRANCH_WEIGHTS = {
  yearBranch: 1.2,
  monthBranch: 2.0,
  dayBranch: 1.5,
  hourBranch: 1.2
};

const TOTAL_WEIGHT = 9.4;

const GENERATES = {
  wood: 'fire',
  fire: 'earth',
  earth: 'metal',
  metal: 'water',
  water: 'wood'
};

const CONTROLS = {
  wood: 'earth',
  earth: 'water',
  water: 'fire',
  fire: 'metal',
  metal: 'wood'
};

const HOUR_BRANCH_MIDPOINT = {
  子: '00:00',
  丑: '02:00',
  寅: '04:00',
  卯: '06:00',
  辰: '08:00',
  巳: '10:00',
  午: '12:00',
  未: '14:00',
  申: '16:00',
  酉: '18:00',
  戌: '20:00',
  亥: '22:00'
};

const APPROX_JIE_DATES = [
  { name: '小寒', month: 1, day: 6 },
  { name: '立春', month: 2, day: 4 },
  { name: '惊蛰', month: 3, day: 6 },
  { name: '清明', month: 4, day: 5 },
  { name: '立夏', month: 5, day: 6 },
  { name: '芒种', month: 6, day: 6 },
  { name: '小暑', month: 7, day: 7 },
  { name: '立秋', month: 8, day: 8 },
  { name: '白露', month: 9, day: 8 },
  { name: '寒露', month: 10, day: 8 },
  { name: '立冬', month: 11, day: 7 },
  { name: '大雪', month: 12, day: 7 }
];

const SIX_CONFLICTS = [
  ['子', '午'],
  ['丑', '未'],
  ['寅', '申'],
  ['卯', '酉'],
  ['辰', '戌'],
  ['巳', '亥']
];

const SIX_COMBINATIONS = [
  ['子', '丑'],
  ['寅', '亥'],
  ['卯', '戌'],
  ['辰', '酉'],
  ['巳', '申'],
  ['午', '未']
];

const THREE_HARMONY = [
  { branches: ['申', '子', '辰'], element: 'water' },
  { branches: ['亥', '卯', '未'], element: 'wood' },
  { branches: ['寅', '午', '戌'], element: 'fire' },
  { branches: ['巳', '酉', '丑'], element: 'metal' }
];

const THREE_PUNISHMENTS = [
  ['寅', '巳', '申'],
  ['丑', '戌', '未']
];

const TWO_PUNISHMENTS = [
  ['子', '卯']
];

const SELF_PUNISHMENTS = ['辰', '午', '酉', '亥'];

const SIX_HARMS = [
  ['子', '未'],
  ['丑', '午'],
  ['寅', '巳'],
  ['卯', '辰'],
  ['申', '亥'],
  ['酉', '戌']
];

module.exports = {
  VERSION,
  JIA_ZI_60,
  ELEMENTS,
  STEM_ELEMENT,
  BRANCH_ELEMENT,
  YANG_STEMS,
  YIN_STEMS,
  STEM_WEIGHTS,
  BRANCH_WEIGHTS,
  TOTAL_WEIGHT,
  GENERATES,
  CONTROLS,
  HOUR_BRANCH_MIDPOINT,
  APPROX_JIE_DATES,
  SIX_CONFLICTS,
  SIX_COMBINATIONS,
  THREE_HARMONY,
  THREE_PUNISHMENTS,
  TWO_PUNISHMENTS,
  SELF_PUNISHMENTS,
  SIX_HARMS
};
