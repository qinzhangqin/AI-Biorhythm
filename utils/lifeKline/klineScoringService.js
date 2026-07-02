const {
  VERSION,
  ELEMENTS,
  STEM_ELEMENT,
  BRANCH_ELEMENT,
  STEM_WEIGHTS,
  BRANCH_WEIGHTS,
  TOTAL_WEIGHT,
  GENERATES,
  CONTROLS,
  SIX_CONFLICTS,
  SIX_COMBINATIONS,
  THREE_HARMONY,
  THREE_PUNISHMENTS,
  TWO_PUNISHMENTS,
  SELF_PUNISHMENTS,
  SIX_HARMS
} = require('./constants.js');
const { getCurrentDaYun, getLiuNianGanZhi } = require('./luckService.js');

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function round1(value) {
  return Math.round(value * 10) / 10;
}

function createEmptyElements() {
  return { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
}

function getRelations(dayMasterElement) {
  const relationByElement = {};
  ELEMENTS.forEach(element => {
    if (element === dayMasterElement) relationByElement[element] = 'same';
    else if (GENERATES[element] === dayMasterElement) relationByElement[element] = 'resource';
    else if (GENERATES[dayMasterElement] === element) relationByElement[element] = 'output';
    else if (CONTROLS[dayMasterElement] === element) relationByElement[element] = 'wealth';
    else if (CONTROLS[element] === dayMasterElement) relationByElement[element] = 'officer';
  });
  return relationByElement;
}

function calculateWeightedFiveElements(pillars) {
  const result = createEmptyElements();
  const add = (element, weight) => {
    if (element && result[element] !== undefined) result[element] += weight;
  };
  add(STEM_ELEMENT[pillars.year.charAt(0)], STEM_WEIGHTS.yearStem);
  add(STEM_ELEMENT[pillars.month.charAt(0)], STEM_WEIGHTS.monthStem);
  add(STEM_ELEMENT[pillars.day.charAt(0)], STEM_WEIGHTS.dayStem);
  add(STEM_ELEMENT[pillars.hour.charAt(0)], STEM_WEIGHTS.hourStem);
  add(BRANCH_ELEMENT[pillars.year.charAt(1)], BRANCH_WEIGHTS.yearBranch);
  add(BRANCH_ELEMENT[pillars.month.charAt(1)], BRANCH_WEIGHTS.monthBranch);
  add(BRANCH_ELEMENT[pillars.day.charAt(1)], BRANCH_WEIGHTS.dayBranch);
  add(BRANCH_ELEMENT[pillars.hour.charAt(1)], BRANCH_WEIGHTS.hourBranch);
  ELEMENTS.forEach(element => { result[element] = round1(result[element]); });
  return result;
}

function calculateBaziMeta(pillars) {
  const dayMaster = pillars.day.charAt(0);
  const dayMasterElement = STEM_ELEMENT[dayMaster];
  const relationByElement = getRelations(dayMasterElement);
  const weightedFiveElements = calculateWeightedFiveElements(pillars);
  const resourceElement = ELEMENTS.find(element => GENERATES[element] === dayMasterElement);
  const support = weightedFiveElements[dayMasterElement] + weightedFiveElements[resourceElement];
  const dayMasterStrength = Number((support / TOTAL_WEIGHT).toFixed(4));
  let strengthType = 'balanced';
  if (dayMasterStrength < 0.45) strengthType = 'weak';
  else if (dayMasterStrength > 0.60) strengthType = 'strong';

  const relationScore = strengthType === 'weak'
    ? { same: 2, resource: 2, output: -1, wealth: -2, officer: -2 }
    : strengthType === 'strong'
      ? { same: -2, resource: -2, output: 2, wealth: 2, officer: 1 }
      : { same: 1, resource: 1, output: 1, wealth: 1, officer: 1 };

  const preferenceScore = createEmptyElements();
  ELEMENTS.forEach(element => {
    preferenceScore[element] = relationScore[relationByElement[element]];
    if (strengthType === 'balanced' && weightedFiveElements[element] / TOTAL_WEIGHT > 0.35) {
      preferenceScore[element] -= 1;
    }
  });

  return {
    dayMaster,
    dayMasterElement,
    dayMasterStrength,
    strengthType,
    weightedFiveElements,
    preferenceScore,
    relationByElement
  };
}

function hasPair(a, b, pairs) {
  return pairs.some(pair => (pair[0] === a && pair[1] === b) || (pair[0] === b && pair[1] === a));
}

function addPairImpact(activeBranch, targetBranch, context, isOriginalTarget) {
  if (!activeBranch || !targetBranch) return 0;
  let impact = 0;
  if (hasPair(activeBranch, targetBranch, SIX_CONFLICTS)) {
    impact -= 3;
    if (isOriginalTarget && targetBranch === context.dayBranch) impact -= 2;
    if (isOriginalTarget && targetBranch === context.monthBranch) impact -= 1;
  }
  if (hasPair(activeBranch, targetBranch, SIX_COMBINATIONS)) {
    impact += 2;
    if (isOriginalTarget && targetBranch === context.dayBranch) impact += 1;
  }
  return impact;
}

function getInteractionImpact(options) {
  const originalBranches = options.originalBranches;
  const allBranches = originalBranches.slice();
  if (options.daYunBranch) allBranches.push(options.daYunBranch);
  if (options.liuNianBranch) allBranches.push(options.liuNianBranch);
  const branchSet = {};
  allBranches.forEach(branch => { branchSet[branch] = true; });

  let impact = 0;
  originalBranches.forEach(branch => {
    impact += addPairImpact(options.liuNianBranch, branch, options, true);
    impact += addPairImpact(options.daYunBranch, branch, options, true);
  });
  impact += addPairImpact(options.liuNianBranch, options.daYunBranch, options, false);

  THREE_HARMONY.forEach(item => {
    if (item.branches.every(branch => branchSet[branch])) {
      if (options.strengthType === 'balanced') impact += 2;
      else if (options.preferenceScore[item.element] > 0) impact += 4;
      else if (options.preferenceScore[item.element] < 0) impact -= 2;
    }
  });

  THREE_PUNISHMENTS.forEach(group => {
    if (group.every(branch => branchSet[branch])) impact -= 2;
  });
  TWO_PUNISHMENTS.forEach(group => {
    if (group.every(branch => branchSet[branch])) impact -= 2;
  });
  SELF_PUNISHMENTS.forEach(branch => {
    const count = allBranches.filter(item => item === branch).length;
    if (count >= 2) impact -= 1;
  });
  SIX_HARMS.forEach(pair => {
    if (branchSet[pair[0]] && branchSet[pair[1]]) impact -= 1;
  });

  return clamp(impact, -12, 12);
}

function getStructureImpact(weightedFiveElements, dayMasterStrength) {
  const ratios = ELEMENTS.map(element => weightedFiveElements[element] / TOTAL_WEIGHT);
  const maxElementRatio = Math.max.apply(null, ratios);
  const missingElementCount = ELEMENTS.filter(element => weightedFiveElements[element] === 0).length;
  let structureImpact = 0;
  if (maxElementRatio > 0.45) structureImpact -= 4;
  if (maxElementRatio > 0.55) structureImpact -= 2;
  if (missingElementCount >= 1) structureImpact -= 2;
  if (missingElementCount >= 2) structureImpact -= 2;
  if (dayMasterStrength >= 0.45 && dayMasterStrength <= 0.60) structureImpact += 2;
  return clamp(structureImpact, -8, 5);
}

function getPillarImpact(pillar, preferenceScore) {
  const stem = pillar.charAt(0);
  const branch = pillar.charAt(1);
  const stemElement = STEM_ELEMENT[stem];
  const branchElement = BRANCH_ELEMENT[branch];
  return preferenceScore[stemElement] * 2 + preferenceScore[branchElement] * 3;
}

function getReason(ganZhi, daYun, impacts) {
  if (impacts.interactionImpact <= -6) {
    return `${ganZhi}年冲刑较重，原局受扰，年度波动加大。`;
  }
  if (impacts.interactionImpact >= 6) {
    return `${ganZhi}年合局成势，岁运配合，阶段表现改善。`;
  }
  if (impacts.daYunImpact >= 6) {
    return `${daYun}大运助力明显，阶段趋势上行。`;
  }
  if (impacts.daYunImpact <= -6) {
    return `${daYun}大运不利，十年阶段承压。`;
  }
  if (impacts.liuNianImpact >= 5) {
    return `${ganZhi}流年五行得用，年度表现改善。`;
  }
  if (impacts.liuNianImpact <= -5) {
    return `${ganZhi}流年五行为忌，年度阻力增加。`;
  }
  if (impacts.structureImpact <= -4) {
    return '原局五行偏枯，遇岁运牵动时承压。';
  }
  if (impacts.structureImpact >= 2) {
    return '原局结构较稳，岁运变化承接较好。';
  }
  return `${ganZhi}年岁运平稳，整体起伏有限。`;
}

function buildChartPoints(normalized, luck, baziMeta) {
  const chartPoints = [];
  const yearBranch = normalized.pillars.year.charAt(1);
  const monthBranch = normalized.pillars.month.charAt(1);
  const dayBranch = normalized.pillars.day.charAt(1);
  const hourBranch = normalized.pillars.hour.charAt(1);
  const originalBranches = [yearBranch, monthBranch, dayBranch, hourBranch];
  const structureImpact = getStructureImpact(baziMeta.weightedFiveElements, baziMeta.dayMasterStrength);
  let previousClose = null;

  for (let age = 1; age <= 100; age++) {
    const year = normalized.birthYear + age - 1;
    const ganZhi = getLiuNianGanZhi(year);
    const currentDaYun = getCurrentDaYun(age, luck);
    const daYunImpact = currentDaYun.pillar === '未起运'
      ? 0
      : getPillarImpact(currentDaYun.pillar, baziMeta.preferenceScore) * 1.2;
    const liuNianImpact = getPillarImpact(ganZhi, baziMeta.preferenceScore) * 0.9;
    const interactionImpact = getInteractionImpact({
      originalBranches,
      monthBranch,
      dayBranch,
      daYunBranch: currentDaYun.branch,
      liuNianBranch: ganZhi.charAt(1),
      preferenceScore: baziMeta.preferenceScore,
      strengthType: baziMeta.strengthType
    });
    const close = clamp(Math.round(55 + daYunImpact + liuNianImpact + interactionImpact + structureImpact), 5, 95);
    const open = age === 1
      ? clamp(close - Math.round((daYunImpact + liuNianImpact) / 3), 5, 95)
      : previousClose;
    const volatility = clamp(Math.round(2 + Math.abs(close - open) * 0.35 + Math.abs(interactionImpact) * 0.25), 2, 12);
    const high = clamp(Math.max(open, close) + volatility, 5, 100);
    const low = clamp(Math.min(open, close) - volatility, 1, 95);
    const score = close;
    const impacts = { daYunImpact, liuNianImpact, interactionImpact, structureImpact };

    chartPoints.push({
      age,
      year,
      ganZhi,
      daYun: currentDaYun.pillar,
      open,
      high,
      low,
      close,
      score,
      reason: getReason(ganZhi, currentDaYun.pillar, impacts),
      scoreBreakdown: {
        base: 55,
        daYunImpact: round1(daYunImpact),
        liuNianImpact: round1(liuNianImpact),
        interactionImpact,
        structureImpact,
        final: score
      }
    });
    previousClose = close;
  }
  return chartPoints;
}

function buildSummary(chartPoints) {
  const scores = chartPoints.map(point => point.score);
  const minScore = Math.min.apply(null, scores);
  const maxScore = Math.max.apply(null, scores);
  const averageScore = round1(scores.reduce((sum, score) => sum + score, 0) / scores.length);
  return {
    minScore,
    maxScore,
    averageScore,
    peakAges: chartPoints.filter(point => point.score === maxScore).map(point => point.age).slice(0, 5),
    lowAges: chartPoints.filter(point => point.score === minScore).map(point => point.age).slice(0, 5)
  };
}

function calculateKLine(normalized, luck, inputHash) {
  const baziMeta = calculateBaziMeta(normalized.pillars);
  const chartPoints = buildChartPoints(normalized, luck, baziMeta);
  return {
    scoringVersion: VERSION.scoring,
    luckVersion: VERSION.luck,
    inputHash,
    baziMeta: {
      dayMaster: baziMeta.dayMaster,
      dayMasterElement: baziMeta.dayMasterElement,
      dayMasterStrength: baziMeta.dayMasterStrength,
      strengthType: baziMeta.strengthType,
      weightedFiveElements: baziMeta.weightedFiveElements,
      preferenceScore: baziMeta.preferenceScore
    },
    luck: {
      direction: luck.direction,
      startAge: luck.startAge,
      startAgeDecimal: luck.startAgeDecimal,
      firstDaYun: luck.firstDaYun,
      cycles: luck.cycles
    },
    chartPoints,
    summary: buildSummary(chartPoints),
    createdAt: 0
  };
}

module.exports = {
  calculateKLine,
  calculateBaziMeta,
  getInteractionImpact,
  getPillarImpact,
  getStructureImpact,
  clamp,
  round1
};
