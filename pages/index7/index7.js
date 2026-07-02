

import uCharts from '../../components/src/u-charts.js';
const { computeBazi } = require('../../utils/BaziCalculator.js');
const { computeLifeKline } = require('../../utils/LifeKlineCalculator.js');

var uChartsInstance = {};


const DEEPSEEK_CONFIG = {
  API_KEY: "YOUR_DEEPSEEK_API_KEY",
  API_URL: "https://api.deepseek.com/chat/completions",
  MODEL: "deepseek-chat"
};


const WEEKLY_SYSTEM_PROMPT = `你是一位深谙周易命理、亲和睿智又略带江湖气的玄学大师。
我会给你某人的生辰八字、五行旺衰、生肖，以及本自然周（周一至周日）的日期范围。
请你为他写一段"本周运势"批语，要求：
- 口吻像一位接地气的玄学大师，可用八字五行、黄历术语，但一定要让普通人听得懂，温暖、有指引性。
- 内容覆盖四个方面，用以下四个小标题分段输出，每段2-3句，不要用markdown符号：
本周总览：
事业财运：
感情人际：
健康提醒：
- 末尾再加一句"大师锦囊："作为本周行动建议，简短有力。
- 不要复述八字数据本身，不要寒暄开场白，直接给批语。`;



function utf8ArrayToStr(array) {
  let out = "", i = 0, len = array.length;
  while (i < len) {
    let c = array[i++];
    if (c >> 4 <= 7) {
      out += String.fromCharCode(c);
    } else if (c >> 4 === 12 || c >> 4 === 13) {
      let char2 = array[i++];
      out += String.fromCharCode(((c & 0x1F) << 6) | (char2 & 0x3F));
    } else if (c >> 4 === 14) {
      let char2 = array[i++];
      let char3 = array[i++];
      out += String.fromCharCode(((c & 0x0F) << 12) | ((char2 & 0x3F) << 6) | ((char3 & 0x3F) << 0));
    }
  }
  return out;
}


function callDeepSeek(systemPrompt, userMessage, onUpdate) {
  return new Promise((resolve, reject) => {
    const requestTask = wx.request({
      url: DEEPSEEK_CONFIG.API_URL,
      method: 'POST',
      header: {
        'Authorization': `Bearer ${DEEPSEEK_CONFIG.API_KEY}`,
        'content-type': 'application/json',
        'Accept': 'text/event-stream'
      },
      data: {
        model: DEEPSEEK_CONFIG.MODEL,
        stream: true,
        temperature: 1.0,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage }
        ]
      },
      responseType: 'arraybuffer',
      enableChunked: true,
      success: () => console.log('DeepSeek 请求已发送'),
      fail: reject
    });

    let pendingBytes = [];
    let consumedText = '';
    let fullContent = '';
    let done = false;

    requestTask.onChunkReceived((response) => {
      if (done) return;
      try {
        const chunkArray = new Uint8Array(response.data);
        for (let i = 0; i < chunkArray.length; i++) pendingBytes.push(chunkArray[i]);
        const decoded = utf8ArrayToStr(pendingBytes);

        const lastNewline = decoded.lastIndexOf('\n');
        if (lastNewline === -1) return;

        const completePart = decoded.slice(consumedText.length, lastNewline);
        consumedText = decoded.slice(0, lastNewline + 1);
        const lines = completePart.split('\n');

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data:')) continue;
          const dataStr = trimmed.slice(5).trim();
          if (dataStr === '[DONE]') {
            done = true;
            resolve(fullContent);
            return;
          }
          try {
            const data = JSON.parse(dataStr);
            const delta = data.choices && data.choices[0] && data.choices[0].delta;
            const piece = delta && delta.content;
            if (piece) {
              fullContent += piece;
              if (onUpdate) onUpdate(piece);
            }
          } catch (e) {
            console.error('JSON解析失败:', e, dataStr);
          }
        }
      } catch (error) {
        reject(error);
      }
    });
  });
}


function getMondayOfWeek(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay();                 
  const offset = (day === 0) ? 6 : day - 1; 
  d.setDate(d.getDate() - offset);
  return fmtDate(d);
}
function addDays(ymd, n) {
  const [y, m, d] = ymd.split('-').map(s => parseInt(s, 10));
  const dt = new Date(y, m - 1, d + n);
  return fmtDate(dt);
}
function fmtDate(d) {
  const y = d.getFullYear();
  const m = ('0' + (d.getMonth() + 1)).slice(-2);
  const dd = ('0' + d.getDate()).slice(-2);
  return `${y}-${m}-${dd}`;
}




const SECTION_COLORS = ['#07C160', '#576B95', '#FF9900', '#9C27B0', '#E53935'];
function parseSections(text) {
  if (!text) return [];
  const sections = [];
  
  const lines = text.replace(/\r/g, '').split('\n');
  
  const titleRe = /^\s*([^：:\n]{2,12})[：:]\s*(.*)$/;
  let cur = null;
  for (let raw of lines) {
    const line = raw.trim();
    if (!line) {
      if (cur && cur.body) cur.body += '\n';
      continue;
    }
    const m = line.match(titleRe);
    
    if (m && m[1].length <= 8) {
      cur = { title: m[1].trim(), body: (m[2] || '').trim() };
      sections.push(cur);
    } else if (cur) {
      cur.body += (cur.body ? '\n' : '') + line;
    } else {
      
      cur = { title: '', body: line };
      sections.push(cur);
    }
  }
  
  const cleaned = sections.filter(s => s.title || s.body);
  cleaned.forEach((s, i) => { s.color = SECTION_COLORS[i % SECTION_COLORS.length]; });
  return cleaned;
}

Page({
  data: {
    hasBirthday: false,    
    userName: '',
    birthDate: '',
    birthTime: '',
    birthPlace: '',
    gender: '未填写',
    currentAge: null,
    nominalAge: null,

    bazi: null,            
    lifeKline: null,       
    klineReady: false,     
    klineNowLeft: -1,      

    
    klineNarrative: '',

    
    weekRange: '',         
    weeklyText: '',        
    weeklySections: [],    
    weeklyLoading: false,

    klineOpts: {
      color: ['#FF9900'],
      padding: [10, 12, 6, 12],
      enableScroll: false,
      legend: { show: false },
      xAxis: {
        labelCount: 6, itemCount: 16, disableGrid: true,
        gridColor: '#EEEEEE', fontColor: '#999999', fontSize: 10
      },
      yAxis: {
        gridType: 'dash', dashLength: 4, gridColor: '#F0F0F0',
        splitNumber: 4, min: 0, max: 100,
        data: [{ min: 0, max: 100, fontColor: '#999999', fontSize: 10 }]
      },
      extra: {
        candle: {
          color: {
            upLine: '#E53935', upFill: '#E53935',
            downLine: '#07C160', downFill: '#07C160'
          },
          average: { show: true, name: ['3年运势均线'], day: [3], color: ['#FF9900'] }
        },
        markLine: { type: 'dash' }
      }
    }
  },

  onLoad() {
    
  },

  onShow() {
    wx.setNavigationBarColor({ frontColor: '#ffffff', backgroundColor: '#07C160' });
    wx.setNavigationBarTitle({ title: '命盘分析' });
    this.loadMingpan();
  },

  
  tapKline(e) {
    if (uChartsInstance['klineChart']) {
      uChartsInstance['klineChart'].showToolTip(e);
    }
  },

  
  loadMingpan() {
    const birthday = wx.getStorageSync('currentBirthday') || null;
    const birthDateRaw = wx.getStorageSync('birthdate') || '';
    const birthDate = (birthday && birthday.date) || birthDateRaw || '';
    const birthTime = (birthday && birthday.birthTime) || '';
    const birthPlace = (birthday && birthday.birthPlace) || '';
    const gender = (birthday && birthday.gender) || '未填写';
    const userName = (birthday && birthday.name) || '';
    
    console.log('[命盘诊断] currentBirthday=', JSON.stringify(birthday),
      '| birthdate=', birthDateRaw, '| 最终用=', birthDate);

    if (!birthDate) {
      this.setData({ hasBirthday: false, bazi: null, lifeKline: null });
      try { wx.removeStorageSync('currentBaziProfile'); } catch (e) {}
      return;
    }

    let bazi = null, kline = null;
    try { bazi = computeBazi(birthDate, birthTime); } catch (e) { console.error('八字排盘失败:', e); }
    
    try {
      kline = computeLifeKline(birthDate, {
        birthTime,
        gender,
        birthPlace,
        birthCity: birthday && (birthday.birthCity || birthday.city),
        longitude: birthday && birthday.longitude,
        latitude: birthday && birthday.latitude,
        pastYears: 5,
        futureYears: 10,
        today: new Date()
      });
    } catch (e) { console.error('K线计算失败:', e); }
    console.log('[命盘诊断] birthDate=', birthDate, '| K线 currentAge=', kline && kline.currentAge,
      '| 八字=', bazi && bazi.baziText);

    const narrative = kline ? this.buildKlineNarrative(kline) : '';
    if (bazi && bazi.valid) {
      this.saveBaziProfile(birthday || {}, bazi, kline, birthDate, birthTime, birthPlace, gender);
    }

    this.setData({
      hasBirthday: true,
      userName, birthDate, birthTime, birthPlace, gender,
      currentAge: kline ? kline.currentAge : null,
      nominalAge: kline ? kline.nominalAge : null,
      bazi, lifeKline: kline,
      klineNarrative: narrative,
      klineReady: false,
      klineNowLeft: -1
    }, () => {
      if (kline) wx.nextTick(() => this.initKlineChart(kline));
      this.loadWeeklyFortune(bazi); 
    });
  },

  saveBaziProfile(birthday, bazi, kline, birthDate, birthTime, birthPlace, gender) {
    const wuxingText = bazi.wuxingStats.map(s => `${s.name}${s.count}`).join(' ');
    const dayMasterText = `${bazi.dayMaster}（${bazi.dayMasterYinYang}${bazi.dayMasterWuxing}）`;
    const pillars = {
      year: bazi.pillars && bazi.pillars.year ? bazi.pillars.year.ganZhi : '',
      month: bazi.pillars && bazi.pillars.month ? bazi.pillars.month.ganZhi : '',
      day: bazi.pillars && bazi.pillars.day ? bazi.pillars.day.ganZhi : '',
      hour: bazi.pillars && bazi.pillars.hour ? bazi.pillars.hour.ganZhi : ''
    };
    const pillarsText = [pillars.year, pillars.month, pillars.day, pillars.hour || '时辰未知'].join(' ');
    const now = Date.now();
    const profile = {
      version: 2,
      name: birthday.name || this.data.userName || '',
      gender: gender || '未填写',
      birthDate: birthDate || '',
      birthTime: birthTime || '',
      birthPlace: birthPlace || '',
      birthProvince: birthday.birthProvince || '',
      birthCity: birthday.birthCity || '',
      longitude: birthday.longitude || null,
      latitude: birthday.latitude || null,
      baziText: bazi.baziText,
      pillarsText,
      pillars,
      dayMaster: bazi.dayMaster,
      dayMasterText,
      dayMasterYinYang: bazi.dayMasterYinYang,
      dayMasterWuxing: bazi.dayMasterWuxing,
      shengXiao: bazi.shengXiao,
      wuxingStats: bazi.wuxingStats,
      wuxingText,
      lacking: bazi.lacking || [],
      lackingText: bazi.lacking && bazi.lacking.length ? bazi.lacking.join('、') : '无明显偏缺',
      note: bazi.note,
      currentAge: kline ? kline.currentAge : null,
      nominalAge: kline ? kline.nominalAge : null,
      ageUpdatedAt: kline ? kline.ageUpdatedAt : now,
      currentDaYun: kline && kline.currentPoint ? kline.currentPoint.daYun : '',
      currentGanZhi: kline && kline.currentPoint ? kline.currentPoint.ganZhi : '',
      updatedAt: now
    };
    try { wx.setStorageSync('currentBaziProfile', profile); } catch (e) {}
  },

  
  buildKlineNarrative(kline) {
    if (!kline) return '';
    const trend = kline.currentTrend || '上行';
    const score = kline.currentFortune;
    const age = kline.currentAge;
    const nominalAge = kline.nominalAge;
    const point = kline.currentPoint || {};
    const ganZhi = point.ganZhi || '';
    const daYun = point.daYun || '';
    let tier;
    if (score >= 70) tier = '运势正旺，红光满面';
    else if (score >= 55) tier = '运势平顺中带起色';
    else if (score >= 45) tier = '运势不温不火，宜守';
    else tier = '运势暂入低谷，宜养精蓄锐';

    return (
      `这一根根烛火，是天地为你刻下的流年印记，一根管一岁：烛的"开盘"是那年生日当天的气运起点，"收盘"是那年走到头时的落点；` +
      `收盘高过开盘便结红烛，主"进"，那年元气上扬、可乘势而为；收盘低于开盘便结绿烛，主"守"，那年宜收敛锋芒、稳中求安。` +
      `烛身（最高到最低）越长，那年起落越大；橙色那条均线，则是你整体气运的来龙去脉。\n` +
      `图中标「今年」红标、并打★的「${point.age || age}岁」那根，便是你当下这一年；命理虚岁为${nominalAge}岁，流年${ganZhi || '未定'}，大运${daYun || '未定'}。` +
      `今岁结${trend === '上行' ? '红' : '绿'}烛，${tier}（综合约 ${score} 分）。` +
      `老夫一句话：顺势时莫张狂，低谷时莫气馁——人生这盘K线，长看终是向阳而生。`
    );
  },

  initKlineChart(kline) {
    if (!kline || !kline.categories || kline.categories.length === 0) return;
    
    const categories = kline.categories.map((c, i) => (i === kline.todayIndex ? '★' + c : c));
    const query = wx.createSelectorQuery().in(this);
    query.select('#klineChart').boundingClientRect((rect) => {
      const ctx = wx.createCanvasContext('klineChart', this);
      const width = (rect && rect.width) ? rect.width : 320;
      const height = (rect && rect.height) ? rect.height : 200;
      try {
        uChartsInstance['klineChart'] = new uCharts(Object.assign({
          type: 'candle',
          context: ctx,
          width: width,
          height: height,
          categories: categories,
          series: kline.series,
          animation: true,
          background: '#FFFFFF'
        }, this.data.klineOpts));
        this.setData({ klineReady: true });
        
        this.placeNowMarker(kline, width);
      } catch (e) {
        console.error('K线绘制失败:', e);
      }
    }).exec();
  },

  
  placeNowMarker(kline, width) {
    const opts = this.data.klineOpts;
    const padLeft = (opts.padding && opts.padding[3]) || 12;
    const padRight = (opts.padding && opts.padding[1]) || 12;
    
    const yAxisWidth = 22;
    const areaLeft = padLeft + yAxisWidth;
    const areaWidth = width - areaLeft - padRight;
    
    const itemCount = (opts.xAxis && opts.xAxis.itemCount) || kline.categories.length;
    const slots = Math.max(itemCount, kline.categories.length);
    const eachSpacing = areaWidth / slots;
    const centerX = areaLeft + eachSpacing * (kline.todayIndex + 0.5);
    
    this.setData({ klineNowLeft: Math.round(centerX) });
  },

  
  loadWeeklyFortune(bazi) {
    const today = new Date();
    const monday = getMondayOfWeek(today);
    const sunday = addDays(monday, 6);
    const weekRange = this.fmtRange(monday, sunday);
    this.setData({ weekRange });

    if (!bazi || !bazi.valid) {
      this.setData({ weeklyText: '尚未排定八字，无法推算本周运势。请先在生日录入中补全出生年月日。', weeklySections: [] });
      return;
    }

    
    const cacheKey = `weekly_${this.data.userName || 'anon'}_${this.data.birthDate}_${monday}`;
    const cached = wx.getStorageSync(cacheKey);
    if (cached) {
      this.setData({ weeklyText: cached, weeklySections: parseSections(cached) });
      return;
    }

    
    this.setData({ weeklyLoading: true, weeklyText: '', weeklySections: [] });
    const wx5 = bazi.wuxingStats.map(s => `${s.name}${s.count}`).join(' ');
    const msg =
      `【八字四柱】${bazi.baziText}\n` +
      `【日主】${bazi.dayMaster}（${bazi.dayMasterYinYang}${bazi.dayMasterWuxing}）　生肖：${bazi.shengXiao}\n` +
      `【五行分布】${wx5}${bazi.lacking.length ? `　偏缺：${bazi.lacking.join('、')}` : ''}\n` +
      `【本周日期】${weekRange}（自然周：周一至周日）\n` +
      `请为他写本周运势批语。`;

    callDeepSeek(WEEKLY_SYSTEM_PROMPT, msg, (piece) => {
      const t = this.data.weeklyText + piece;
      this.setData({ weeklyText: t, weeklySections: parseSections(t) });
    }).then((full) => {
      this.setData({ weeklyLoading: false, weeklySections: parseSections(full) });
      try { wx.setStorageSync(cacheKey, full); } catch (e) {}
    }).catch((err) => {
      console.error('本周运势失败:', err);
      this.setData({ weeklyLoading: false, weeklyText: '本周运势推算失败，请稍后下拉重试。', weeklySections: [] });
    });
  },

  fmtRange(monday, sunday) {
    const a = monday.split('-').map(s => parseInt(s, 10));
    const b = sunday.split('-').map(s => parseInt(s, 10));
    return `${a[1]}月${a[2]}日 ~ ${b[1]}月${b[2]}日`;
  },

  goAddBirthday() {
    wx.reLaunch({ url: '/pages/index1/index1' });
  }
});
