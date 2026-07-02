
const app = getApp()
const lottie = require('lottie-miniprogram');
const animations = require('../../utils/animation');
const cityCoordinates = require('../../utils/cityCoordinates');

Page({
  lottieInstance: null,

  
  data: {
    name: '',
    birthdate: '选择您的生日',
    genderOptions: ['男', '女', '不便透露'],
    genderIndex: 2,
    gender: '不便透露',
    birthdays: [],
    isSubmitting: false,
    showForm: false,
    isFormValid: false,  
    
    shichenOptions: ['未知/不确定', '子时 (23:00-01:00)', '丑时 (01:00-03:00)', '寅时 (03:00-05:00)', '卯时 (05:00-07:00)', '辰时 (07:00-09:00)', '巳时 (09:00-11:00)', '午时 (11:00-13:00)', '未时 (13:00-15:00)', '申时 (15:00-17:00)', '酉时 (17:00-19:00)', '戌时 (19:00-21:00)', '亥时 (21:00-23:00)'],
    shichenIndex: 0,
    birthPlace: '',
    birthProvince: '',
    birthCity: '',
    longitude: null,
    latitude: null,
    birthPlaceColumns: cityCoordinates.getPickerColumns(0),
    birthPlaceValue: [0, 0]
  },

  
  onLoad(options) {
    
    const storedBirthdate = wx.getStorageSync('birthdate');
    const storedBirthdays = wx.getStorageSync('birthdays') || [];
    
    
    if (storedBirthdate || storedBirthdays.length > 0) {
      wx.reLaunch({
        url: '../index2/index2'
      });
      return; 
    }

    
    this.initLottieAnimation();
    
    
    setTimeout(() => {
      this.setData({
        showForm: true
      })
    }, 800)
  },

  
  onReady() {

  },

  
  onShow() {
    
    wx.setNavigationBarColor({
      frontColor: '#ffffff',
      backgroundColor: '#07C160'
    });
    
    
    wx.setNavigationBarTitle({
      title: ''
    });
  },

  
  onHide() {

  },

  
  onUnload() {
    if (this.lottieInstance) {
      this.lottieInstance.destroy();
    }
  },

  
  onPullDownRefresh() {

  },

  
  onReachBottom() {

  },

  
  onShareAppMessage() {

  },

  
  validateForm() {
    const { name, birthdate } = this.data;
    const isFormValid = name.trim() !== '' && birthdate !== '选择您的生日';
    this.setData({ isFormValid });
  },

  onNameInput(e) {
    this.setData({
      name: e.detail.value.trim()
    });
    this.validateForm();
  },

  onDateChange(e) {
    this.setData({
      birthdate: e.detail.value
    });
    this.validateForm();
  },

  onGenderChange(e) {
    const index = Number(e.detail.value);
    this.setData({
      genderIndex: index,
      gender: this.data.genderOptions[index]
    });
  },

  
  onShichenChange(e) {
    this.setData({
      shichenIndex: Number(e.detail.value)
    });
  },

  
  onBirthPlaceInput(e) {
    this.setData({
      birthPlace: e.detail.value.trim()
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
      birthPlace: selection.birthPlace,
      birthProvince: selection.province,
      birthCity: selection.city,
      longitude: selection.longitude,
      latitude: selection.latitude
    });
  },

  saveBirthday() {
    const {
      name,
      birthdate,
      gender,
      isSubmitting,
      isFormValid,
      shichenIndex,
      shichenOptions,
      birthPlace,
      birthProvince,
      birthCity,
      longitude,
      latitude
    } = this.data;
    
    
    if (!isFormValid || isSubmitting) {
      if (!isFormValid) {
        wx.showToast({
          title: '请填写完整信息',
          icon: 'none'
        });
      }
      return;
    }

    this.setData({ isSubmitting: true });

    
    const existingBirthdays = wx.getStorageSync('birthdays') || [];
    
    
    const isDuplicate = existingBirthdays.some(item => 
      item.name === name && item.date === birthdate
    );

    if (isDuplicate) {
      wx.showToast({
        title: '该生日信息已存在',
        icon: 'none'
      });
      this.setData({ isSubmitting: false });
      return;
    }

    
    const today = new Date();
    const birthDate = new Date(birthdate);
    const days = Math.floor((today - birthDate) / (1000 * 60 * 60 * 24));
    
    const physical = Math.sin(2 * Math.PI * days / 23) * 100;
    const emotional = Math.sin(2 * Math.PI * days / 28) * 100;
    const intellectual = Math.sin(2 * Math.PI * days / 33) * 100;
    const spiritual = Math.sin(2 * Math.PI * days / 38) * 100;
    const aesthetic = Math.sin(2 * Math.PI * days / 43) * 100;
    const overall = (physical + emotional + intellectual + spiritual + aesthetic) / 5;

    
    let avatar = '/images/normal.png';
    if (overall > 80) {
      avatar = '/images/good.png';
    } else if (overall > 60) {
      avatar = '/images/normal.png';
    } else {
      avatar = '/images/low.png';
    }

    
    const newBirthday = {
      name,
      date: birthdate,  
      gender: gender || '不便透露',
      
      birthTime: shichenIndex > 0 ? shichenOptions[shichenIndex] : '',
      birthPlace: birthPlace || '',
      birthProvince: birthProvince || '',
      birthCity: birthCity || '',
      longitude: birthPlace ? longitude : null,
      latitude: birthPlace ? latitude : null,
      avatar  
    };

    
    const updatedBirthdays = [...existingBirthdays, newBirthday];
    wx.setStorageSync('birthdays', updatedBirthdays);
    wx.setStorageSync('birthdate', birthdate);
    wx.setStorageSync('currentBirthday', newBirthday);

    
    getApp().globalData.biorhythms = {
      physical,
      emotional,
      intellectual,
      spiritual,
      aesthetic,
      overall
    };

    
    wx.setStorageSync('biorhythms', getApp().globalData.biorhythms);

    
    wx.showToast({
      title: '保存成功',
      icon: 'success',
      duration: 1500
    });

    
    setTimeout(() => {
      wx.reLaunch({
        url: '../index2/index2'
      });
    }, 1500);
  },

  
  navigateToIndex5() {
    wx.reLaunch({
      url: '/pages/index2/index2'
    });
  },

  
  navigateBack() {
    wx.navigateBack({
      delta: 1
    });
  },

  
  initLottieAnimation() {
    wx.createSelectorQuery()
      .select('#lottie-canvas')
      .node()
      .exec((res) => {
        if (!res[0] || !res[0].node) {
          console.error('找不到 canvas 节点');
          return;
        }

        const canvas = res[0].node;
        const context = canvas.getContext('2d');
        
        
        const { pixelRatio } = wx.getSystemInfoSync();
        canvas.width = 300 * pixelRatio;
        canvas.height = 300 * pixelRatio;

        lottie.setup(canvas);

        this.lottieInstance = lottie.loadAnimation({
          animationData: animations.animationGirl,
          loop: true,
          autoplay: true,
          rendererSettings: { context }
        });
      });
  },

  
  loadLottieAnimation: function() {
    
    const lottieData = {
      "v": "5.5.7",
      "fr": 30,
      "ip": 0,
      "op": 60,
      "w": 400,
      "h": 400,
      "nm": "Birthday Animation",
      "ddd": 0,
      "assets": [],
      "layers": [
        {
          "ddd": 0,
          "ind": 1,
          "ty": 4,
          "nm": "Cake",
          "sr": 1,
          "ks": {
            "o": { "a": 0, "k": 100 },
            "r": { "a": 0, "k": 0 },
            "p": { "a": 0, "k": [200, 200, 0] },
            "a": { "a": 0, "k": [0, 0, 0] },
            "s": { "a": 0, "k": [100, 100, 100] }
          },
          "ao": 0,
          "shapes": [
            {
              "ty": "gr",
              "it": [
                {
                  "ty": "rc",
                  "d": 1,
                  "s": { "a": 0, "k": [120, 80] },
                  "p": { "a": 0, "k": [0, 0] },
                  "r": { "a": 0, "k": 10 }
                },
                {
                  "ty": "fl",
                  "c": { "a": 0, "k": [0.95, 0.76, 0.33, 1] },
                  "o": { "a": 0, "k": 100 }
                }
              ]
            }
          ]
        }
      ]
    }

    this.setData({
      lottieData: lottieData
    })

    
    this.initLottieAnimation()
  }
})
