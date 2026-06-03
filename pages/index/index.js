/**
 * pages/index/index.js
 * 笑声文档工具箱 - 首页工具导航
 */

Page({
  data: {
    // 顶部大图标随机表情
    heroEmoji: '😊'
  },

  onLoad() {
    // 随机选一个笑脸表情
    const emojis = ['😊', '😄', '🥳', '✨', '🎉', '💪', '🌟', '😎']
    this.setData({ heroEmoji: emojis[Math.floor(Math.random() * emojis.length)] })
    console.log('📋 首页加载完成')
  },

  onShow() {
    console.log('📋 首页显示')
  },

  navigateTo(e) {
    const url = e.currentTarget.dataset.url
    if (!url) {
      wx.showToast({ title: '页面路径错误', icon: 'none' })
      return
    }

    wx.navigateTo({
      url: url,
      fail: (err) => {
        console.error('页面跳转失败:', err)
        wx.showToast({ title: '页面加载失败，请重试', icon: 'none', duration: 2000 })
      }
    })
  },

  onShareAppMessage() {
    return {
      title: '笑声文档工具箱 - PDF处理/二维码/格式转换/图片压缩/文件校验',
      path: '/pages/index/index',
      imageUrl: ''
    }
  },

  onShareTimeline() {
    return {
      title: '笑声文档工具箱 - 纯本地文件处理神器',
      query: ''
    }
  }
})
