
import uCharts from '../../components/src/u-charts.js';
const cityCoordinates = require('../../utils/cityCoordinates');
var uChartsInstance = {};

Page({
  data: {
    birthdays: [],
    showAddModal: false,
    newBirthday: {
      name: '',
      date: '',
      gender: '不便透露',
      birthTime: '',  
      birthPlace: '',
      birthProvince: '',
      birthCity: '',
      longitude: null,
      latitude: null,
      avatar: ''  
    },
    
    genderOptions: ['男', '女', '不便透露'],
    genderIndex: 2,
    shichenOptions: ['未知/不确定', '子时 (23:00-01:00)', '丑时 (01:00-03:00)', '寅时 (03:00-05:00)', '卯时 (05:00-07:00)', '辰时 (07:00-09:00)', '巳时 (09:00-11:00)', '午时 (11:00-13:00)', '未时 (13:00-15:00)', '申时 (15:00-17:00)', '酉时 (17:00-19:00)', '戌时 (19:00-21:00)', '亥时 (21:00-23:00)'],
    shichenIndex: 0,
    birthPlaceColumns: cityCoordinates.getPickerColumns(0),
    birthPlaceValue: [0, 0],
    compareCount: 0,  
    firstCompare: null,  
    scrollTop: 0,  
    containerStyle: 'height: 100vh; overflow: hidden;', 
    cWidth: 750,
    cHeight: 500,
    
    buttonStates: [],
    opts: {
      timing: "easeOut",
      duration: 1000,
      rotate: false,
      rotateLock: false,
      background: "#FFFFFF",
      color: ["#1890FF","#91CB74","#FAC858","#EE6666","#73C0DE","#3CA272","#FC8452","#9A60B4","#ea7ccc"],
      padding: [5,5,5,5],
      fontSize: 13,
      fontColor: "#666666",
      dataLabel: false,
      dataPointShape: true,
      dataPointShapeType: "solid",
      touchMoveLimit: 60,
      enableScroll: false,
      enableMarkLine: false,
      legend: {
        show: true,
        position: "right",
        lineHeight: 25,
        float: "center",
        padding: 5,
        margin: 5,
        backgroundColor: "rgba(0,0,0,0)",
        borderColor: "rgba(0,0,0,0)",
        borderWidth: 0,
        fontSize: 13,
        fontColor: "#666666",
        hiddenColor: "#CECECE",
        itemGap: 10
      },
      extra: {
        radar: {
          gridType: "radar",
          gridColor: "#CCCCCC",
          gridCount: 3,
          opacity: 0.2,
          max: 100,
          labelShow: true,
          gridEval: 1,
          radius: 0,
          axisLabel: false,
          axisLabelTofix: 0,
          labelColor: "#666666",
          labelPointShow: false,
          labelPointRadius: 3,
          labelPointColor: "#CCCCCC",
          border: false,
          borderWidth: 2,
          linearType: "none"
        }
      }
    },
    chartData: {
      categories: ["综合", "体能", "情绪", "智力", "精神", "美感"],
      series: [
        {
          name: "生物节律",
          data: [0, 0, 0, 0, 0, 0]
        }
      ]
    },
    animationData: {}, 
  },

  onLoad(options) {
    const birthdays = wx.getStorageSync('birthdays') || [];
    const updatedBirthdays = birthdays.map(birthday => {
      const biorhythmData = this.calculateBiorhythm(birthday.date);
      return {
        ...birthday,
        avatar: this.updateAvatarByBiorhythm(biorhythmData[0])
      };
    });

    
    const buttonStates = updatedBirthdays.map(() => ({
      compareDisabled: false,
      compareClass: 'compare-btn'
    }));

    this.setData({ 
      birthdays: updatedBirthdays,
      buttonStates: buttonStates
    });
    wx.setStorageSync('birthdays', updatedBirthdays);

    
    const sysInfo = wx.getSystemInfoSync();
    this.setData({
      cWidth: sysInfo.windowWidth,
      cHeight: 500 / 750 * sysInfo.windowWidth
    }, () => {
      this.initChart();  
    });

    
    const hasVisited = wx.getStorageSync('hasVisitedIndex6');
    if (!hasVisited) {
      this.showInfoModal();  
      wx.setStorageSync('hasVisitedIndex6', true);  
    }

    
    this.updatePageScrollable(updatedBirthdays.length);
  },

  onShow() {
    
    const fromEmptyState = wx.getStorageSync('fromEmptyState');
    if (fromEmptyState) {
      
      wx.removeStorageSync('fromEmptyState');
      
      this.handleEmptyUserInfo();
    }
    
    
    const birthdays = wx.getStorageSync('birthdays') || [];
    
    
    const currentBirthday = wx.getStorageSync('currentBirthday');
    
    
    if (currentBirthday) {
      
      const index = birthdays.findIndex(b => b.name === currentBirthday.name);
      
      if (index !== -1) {
        
        birthdays[index].date = currentBirthday.date;
        
        
        const biorhythmData = this.calculateBiorhythm(currentBirthday.date);
        birthdays[index].avatar = this.updateAvatarByBiorhythm(biorhythmData[0]);
        
        
        wx.setStorageSync('birthdays', birthdays);
      }
    }
    
    
    const updatedBirthdays = birthdays.map(birthday => {
      const biorhythmData = this.calculateBiorhythm(birthday.date);
      return {
        ...birthday,
        avatar: this.updateAvatarByBiorhythm(biorhythmData[0])
      };
    });
    
    
    const buttonStates = updatedBirthdays.map(() => ({
      compareDisabled: false,
      compareClass: 'compare-btn'
    }));
    
    
    this.setData({ 
      birthdays: updatedBirthdays,
      buttonStates: buttonStates
    });
    
    
    this.updatePageScrollable(updatedBirthdays.length);
    
    
    wx.setNavigationBarColor({
      frontColor: '#ffffff',
      backgroundColor: '#07C160'
    });
    
    
    wx.setNavigationBarTitle({
      title: ''
    });
  },

  initChart() {
    const ctx = wx.createCanvasContext('radarChart', this);
    uChartsInstance['radarChart'] = new uCharts({
      type: "radar",
      context: ctx,
      width: this.data.cWidth,
      height: this.data.cHeight,
      categories: this.data.chartData.categories,
      series: this.data.chartData.series,
      animation: true,
      ...this.data.opts
    });
  },

  tap(e) {
    uChartsInstance[e.target.id].touchLegend(e);
    uChartsInstance[e.target.id].showToolTip(e);
  },

  
  showAddBirthdayModal() {
    if (this.data.birthdays.length >= 10) {
      wx.showToast({
        title: '最多只能添加10个生日',
        icon: 'none'
      });
      return;
    }
    this.setData({
      showAddModal: true,
      newBirthday: {
        name: '',
        date: '',
        gender: '不便透露',
        birthTime: '',
        birthPlace: '',
        birthProvince: '',
        birthCity: '',
        longitude: null,
        latitude: null,
        avatar: ''
      },
      genderIndex: 2,
      shichenIndex: 0,
      birthPlaceColumns: cityCoordinates.getPickerColumns(0),
      birthPlaceValue: [0, 0]
    });
  },

  
  hideAddBirthdayModal() {
    this.setData({
      showAddModal: false
    });
  },

  
  onNameInput(e) {
    this.setData({
      'newBirthday.name': e.detail.value
    });
  },

  
  onDateChange(e) {
    this.setData({
      'newBirthday.date': e.detail.value
    });
  },

  onGenderChange(e) {
    const index = Number(e.detail.value);
    this.setData({
      genderIndex: index,
      'newBirthday.gender': this.data.genderOptions[index]
    });
  },

  
  onShichenChange(e) {
    const index = Number(e.detail.value);
    this.setData({
      shichenIndex: index,
      'newBirthday.birthTime': index > 0 ? this.data.shichenOptions[index] : ''
    });
  },

  
  onBirthPlaceInput(e) {
    this.setData({
      'newBirthday.birthPlace': e.detail.value.trim()
    });
  },

  onBirthPlaceColumnChange(e) {
    const { column, value } = e.detail;
    if (column !== 0) return;
    this.setData({
      birthPlaceValue: [value, 0],
      birthPlaceColumns: cityCoordinates.getPickerColumns(value)
    });
  },

  onBirthPlaceChange(e) {
    const value = e.detail.value;
    const selection = cityCoordinates.getPickerSelection(value);
    if (!selection) return;
    this.setData({
      birthPlaceValue: value,
      birthPlaceColumns: cityCoordinates.getPickerColumns(value[0]),
      'newBirthday.birthPlace': selection.birthPlace,
      'newBirthday.birthProvince': selection.province,
      'newBirthday.birthCity': selection.city,
      'newBirthday.longitude': selection.longitude,
      'newBirthday.latitude': selection.latitude
    });
  },

  
  updateAvatarByBiorhythm(average) {
    if (average > 80) {
      return '/images/good.png';
    } else if (average > 60) {
      return '/images/normal.png';
    } else {
      return '/images/low.png';
    }
  },

  
  saveBirthday() {
    const { newBirthday, birthdays, buttonStates } = this.data;
    
    if (!newBirthday.name || !newBirthday.date) {
      wx.showToast({
        title: '请填写完整信息',
        icon: 'none'
      });
      return;
    }

    if (birthdays.length >= 10) {
      wx.showToast({
        title: '最多只能添加10个生日',
        icon: 'none'
      });
      return;
    }

    
    const biorhythmData = this.calculateBiorhythm(newBirthday.date);
    newBirthday.avatar = this.updateAvatarByBiorhythm(biorhythmData[0]);

    const updatedBirthdays = [...birthdays, newBirthday];
    
    
    const updatedButtonStates = [...buttonStates, {
      compareDisabled: false,
      compareClass: 'compare-btn'
    }];
    
    
    wx.setStorageSync('birthdays', updatedBirthdays);
    
    this.setData({
      birthdays: updatedBirthdays,
      buttonStates: updatedButtonStates,
      showAddModal: false,
      scrollTop: 99999  
    });

    wx.showToast({
      title: '添加成功',
      icon: 'success'
    });
  },

  
  deleteBirthday(e) {
    const index = e.currentTarget.dataset.index;
    const deletedBirthday = this.data.birthdays[index];
    const birthdays = this.data.birthdays.filter((_, i) => i !== index);
    
    
    const buttonStates = this.data.buttonStates.filter((_, i) => i !== index);
    
    
    wx.setStorageSync('birthdays', birthdays);
    
    
    const currentBirthday = wx.getStorageSync('currentBirthday');
    
    if (currentBirthday && currentBirthday.date === deletedBirthday.date && currentBirthday.name === deletedBirthday.name) {
      
      wx.removeStorageSync('birthdate');
      wx.removeStorageSync('currentBirthday');
      
      
      wx.setStorageSync('birthdayDeleted', true);
    }
    
    this.setData({ 
      birthdays,
      buttonStates
    });
    
    
    this.updatePageScrollable(birthdays.length);
    
    wx.showToast({
      title: '删除成功',
      icon: 'success'
    });
  },

  
  navigateToDetail(e) {
    const { index } = e.currentTarget.dataset;
    const birthday = this.data.birthdays[index];
    
    
    wx.setStorageSync('birthdate', birthday.date);
    wx.setStorageSync('currentBirthday', birthday);
    
    
    wx.navigateTo({
      url: '/pages/index2/index2'
    });
  },

  
  handleEmptyUserInfo() {
    
    this.showAddBirthdayModal();
  },

  
  compareBirthday(e) {
    const { index } = e.currentTarget.dataset;
    const birthday = this.data.birthdays[index];
    
    
    if (this.data.buttonStates[index].compareDisabled) {
      return;
    }

    if (this.data.compareCount === 0) {
      
      const biorhythmData = this.calculateBiorhythm(birthday.date);
      
      
      const buttonStates = [...this.data.buttonStates];
      buttonStates[index] = {
        compareDisabled: true,
        compareClass: 'compare-btn disabled'
      };
      
      this.setData({
        firstCompare: {
          name: birthday.name,
          data: biorhythmData
        },
        compareCount: 1,
        'chartData.series': [{
          name: birthday.name,
          data: biorhythmData
        }],
        buttonStates: buttonStates
      });
      this.initChart();
      wx.showToast({
        title: '请选择第二个比较对象',
        icon: 'none'
      });
    } else if (this.data.compareCount === 1) {
      
      const biorhythmData = this.calculateBiorhythm(birthday.date);
      
      
      const buttonStates = [...this.data.buttonStates];
      buttonStates[index] = {
        compareDisabled: true,
        compareClass: 'compare-btn disabled'
      };
      
      this.setData({
        compareCount: 2,
        'chartData.series': [
          {
            name: this.data.firstCompare.name,
            data: this.data.firstCompare.data
          },
          {
            name: birthday.name,
            data: biorhythmData
          }
        ],
        buttonStates: buttonStates
      });
      this.initChart();
    } else {
      
      
      const buttonStates = this.data.buttonStates.map(() => ({
        compareDisabled: false,
        compareClass: 'compare-btn'
      }));
      
      this.setData({
        compareCount: 0,
        firstCompare: null,
        'chartData.series': [{
          name: "生物节律",
          data: [0, 0, 0, 0, 0, 0]
        }],
        buttonStates: buttonStates
      });
      this.initChart();
      wx.showToast({
        title: '已重置比较',
        icon: 'none'
      });
    }
  },

  calculateBiorhythm(birthdate) {
    const birthDateObj = new Date(birthdate);
    const targetDate = new Date();
    const lifeDays = Math.floor((targetDate - birthDateObj) / (24 * 3600 * 1000));

    
    const physical = Math.round(Math.sin((2 * Math.PI * lifeDays) / 23) * 30 + 70);
    const emotional = Math.round(Math.sin((2 * Math.PI * lifeDays) / 28) * 30 + 70);
    const intellectual = Math.round(Math.sin((2 * Math.PI * lifeDays) / 33) * 30 + 70);
    const spirit = Math.round(Math.sin((2 * Math.PI * lifeDays) / 53) * 30 + 70);
    const aesthetics = Math.round(Math.sin((2 * Math.PI * lifeDays) / 43) * 30 + 70);
    const average = Math.round((physical + emotional + intellectual + (spirit + aesthetics)*0.1) / ((3+2*0.1)));

    
    return [average, physical, emotional, intellectual, spirit, aesthetics];
  },

  showInfoModal() {
    wx.showModal({
      title: '📁 节律面板介绍',
      content: '🌟 欢迎使用节律面板！\n\n' +
               '主要功能：\n' +
               '📊 雷达图展示\n' +
               '直观展示多维度生物节律状态\n\n' +
               '👥 多人管理\n' +
               '可添加最多10个生日数据\n\n' +
               '🔄 数据对比\n' +
               '支持多人节律数据比较分析\n\n' +
               '💡 使用提示：\n' +
               '· 点击"添加生日"新增数据\n' +
               '· 使用比较功能分析差异\n' +
               '· 点击人名查看详细信息',
      confirmText: '我知道了',
      confirmColor: '#07C160',
      showCancel: false,
      success: (res) => {
        if (res.confirm) {
          
          const animation = wx.createAnimation({
            duration: 500,
            timingFunction: 'ease',
          });
          animation.translateY(-10).step();
          animation.translateY(0).step();
          this.setData({
            animationData: animation.export()
          });
        }
      }
    });
  },

  
  updatePageScrollable(birthdaysCount) {
    
    const systemInfo = wx.getSystemInfoSync();
    const windowHeight = systemInfo.windowHeight;
    
    
    const itemHeight = 220 / 2; 
    const headerHeight = 120 / 2; 
    const radarChartHeight = 250; 
    
    
    const contentHeight = birthdaysCount * itemHeight + headerHeight + radarChartHeight;
    
    
    wx.pageScrollTo({
      scrollTop: 0,
      duration: 300
    });
    
    
    if (birthdaysCount > 5) {
      
      this.setData({
        containerStyle: 'height: auto; min-height: 100vh; overflow-y: auto;'
      });
    } else {
      
      
      this.setData({
        containerStyle: 'height: auto; min-height: 100vh; overflow-y: visible;'
      });
    }
  },

  
  navigateToIndex5() {
    wx.reLaunch({
      url: '/pages/index5/index5'
    });
  },

  
  navigateBack() {
    
    const pages = getCurrentPages();
    
    
    if (pages.length > 1) {
      wx.navigateBack({
        delta: 1
      });
    } else {
      
      wx.reLaunch({
        url: '/pages/index5/index5'
      });
    }
  },
})
