const {
  VERSION,
  STEM_ELEMENT,
  BRANCH_ELEMENT
} = require('./constants.js');

function normalizeGender(gender) {
  if (gender === 'male' || gender === 'female') return gender;
  const text = String(gender || '');
  if (text.indexOf('女') !== -1) return 'female';
  if (text.indexOf('男') !== -1) return 'male';
  return 'male';
}

function normalizePlace(birthPlace) {
  if (typeof birthPlace === 'string') {
    return { city: birthPlace, longitude: 0, latitude: 0 };
  }
  const place = birthPlace || {};
  return {
    city: String(place.city || place.name || ''),
    longitude: Number(Number(place.longitude || 0).toFixed(4)),
    latitude: Number(Number(place.latitude || 0).toFixed(4))
  };
}

function normalizePillar(pillar, name) {
  if (!pillar || typeof pillar !== 'string' || pillar.length < 2) {
    throw new Error(`Invalid ${name} pillar`);
  }
  const stem = pillar.charAt(0);
  const branch = pillar.charAt(1);
  if (!STEM_ELEMENT[stem] || !BRANCH_ELEMENT[branch]) {
    throw new Error(`Invalid ${name} pillar`);
  }
  return stem + branch;
}

function normalizeLifeKLineInput(input) {
  if (!input || !input.birthDate || !input.pillars) {
    throw new Error('Invalid life K line input');
  }
  const birthDate = String(input.birthDate).slice(0, 10);
  const birthYear = Number(birthDate.slice(0, 4));
  if (!birthYear || birthDate.length !== 10) {
    throw new Error('Invalid birthDate');
  }

  const pillars = {
    year: normalizePillar(input.pillars.year, 'year'),
    month: normalizePillar(input.pillars.month, 'month'),
    day: normalizePillar(input.pillars.day, 'day'),
    hour: normalizePillar(input.pillars.hour, 'hour')
  };

  const birthHourBranch = input.birthHourBranch || pillars.hour.charAt(1);
  if (!BRANCH_ELEMENT[birthHourBranch]) {
    throw new Error('Invalid birthHourBranch');
  }

  const birthPlace = normalizePlace(input.birthPlace);
  const normalizedInput = {
    gender: normalizeGender(input.gender),
    birthDate,
    birthHourBranch,
    city: birthPlace.city,
    longitude: birthPlace.longitude,
    latitude: birthPlace.latitude,
    pillars,
    algorithm: {
      luckVersion: VERSION.luck,
      scoringVersion: VERSION.scoring
    }
  };

  return {
    gender: normalizedInput.gender,
    birthDate,
    birthYear,
    birthHourBranch,
    birthPlace,
    pillars,
    normalizedInput
  };
}

function stableStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(stableStringify).join(',') + ']';
  return '{' + Object.keys(value).sort().map(key => {
    return JSON.stringify(key) + ':' + stableStringify(value[key]);
  }).join(',') + '}';
}

function hashString(value) {
  let hash = 2166136261;
  const text = String(value);
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
  }
  return ('00000000' + (hash >>> 0).toString(16)).slice(-8);
}

function getInputHash(normalizedInput) {
  return hashString(stableStringify(normalizedInput));
}

module.exports = {
  normalizeGender,
  normalizeLifeKLineInput,
  stableStringify,
  getInputHash
};
