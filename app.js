// app.js
// 笑声文档工具箱 - 纯本地数据处理小程序

App({
  onLaunch() {
    const systemInfo = wx.getSystemInfoSync()
    this.globalData.systemInfo = systemInfo
    this.globalData.statusBarHeight = systemInfo.statusBarHeight
    console.log('😊 笑声文档工具箱启动', systemInfo.model, 'SDKVersion:', systemInfo.SDKVersion)

    // 注册隐私授权事件处理器（基础库 2.32.3+）
    if (wx.onNeedPrivacyAuthorization) {
      wx.onNeedPrivacyAuthorization((resolve, eventInfo) => {
        console.log('触发隐私授权请求:', eventInfo)
        wx.showModal({
          title: '🔒 隐私保护指引',
          content: '欢迎使用笑声文档工具箱！😊\n\n本工具所有功能均在您的设备本地运行，不会上传任何数据到服务器：\n\n📄 PDF处理：文件仅在本机合并/拆分/提取\n📱 二维码：生成和识别均在本地处理\n🔄 格式转换：图片转PDF完全本地化\n📊 Excel解析：文件在本地解析为JSON\n🗜️ 图片压缩：使用本机Canvas处理\n🔐 文件校验：MD5计算完全离线\n\n点击"同意"表示您已知悉以上隐私保护措施。',
          confirmText: '同意并继续',
          cancelText: '拒绝',
          success: (res) => {
            if (res.confirm) {
              console.log('用户同意隐私协议')
              resolve({ buttonId: 'agree-btn', event: 'agree' })
            } else {
              console.log('用户拒绝隐私协议')
              resolve({ buttonId: 'disagree-btn', event: 'disagree' })
            }
          }
        })
      })
    }
  },

  onShow() {
    console.log('😊 笑声文档工具箱 - 前台显示')
  },

  onHide() {
    console.log('😊 笑声文档工具箱 - 后台隐藏')
  },

  onError(err) {
    console.error('应用全局错误:', err)
  },

  globalData: {
    systemInfo: null,
    statusBarHeight: 0,
    LARGE_FILE_THRESHOLD: 50 * 1024 * 1024
  }
})
