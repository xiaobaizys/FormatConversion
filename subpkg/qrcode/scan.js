/**
 * subpkg/qrcode/scan.js
 * 二维码扫描/识别页面逻辑
 */

import { scanQRCode } from '../../utils/qrcodeHelper'

// 扫码类型映射
const SCAN_TYPE_MAP = {
  'QR_CODE': '二维码',
  'AZTEC': 'Aztec码',
  'CODABAR': 'Codabar码',
  'CODE_39': 'Code 39',
  'CODE_93': 'Code 93',
  'CODE_128': 'Code 128',
  'DATA_MATRIX': 'Data Matrix',
  'EAN_8': 'EAN-8',
  'EAN_13': 'EAN-13',
  'ITF': 'ITF码',
  'PDF_417': 'PDF417',
  'UPC_A': 'UPC-A',
  'UPC_E': 'UPC-E',
  'WX_CODE': '微信码',
  'MAXICODE': 'MaxiCode',
  'RSS_14': 'RSS-14',
  'RSS_EXPANDED': 'RSS扩展'
}

// 最大历史记录数
const MAX_HISTORY = 20

Page({
  data: {
    scanResult: '',         // 扫描结果
    scanType: '',           // 码类型
    scanTypeText: '',       // 码类型中文
    isURL: false,           // 结果是否为URL
    scanHistory: []         // 扫描历史
  },

  onLoad() {
    // 加载扫描历史
    this.loadHistory()
  },

  /**
   * 从本地存储加载历史记录
   */
  loadHistory() {
    try {
      const history = wx.getStorageSync('scan_history') || []
      this.setData({ scanHistory: history })
    } catch (err) {
      console.error('加载历史记录失败:', err)
    }
  },

  /**
   * 保存扫描结果到历史
   */
  saveToHistory(result, scanType) {
    const history = this.data.scanHistory

    // 去重：相同内容不重复添加
    const exists = history.find(item => item.text === result)
    if (exists) return

    history.unshift({
      text: result,
      type: scanType,
      typeText: SCAN_TYPE_MAP[scanType] || scanType || '未知',
      time: Date.now()
    })

    // 限制数量
    if (history.length > MAX_HISTORY) {
      history.splice(MAX_HISTORY)
    }

    this.setData({ scanHistory: history })

    try {
      wx.setStorageSync('scan_history', history)
    } catch (err) {
      console.error('保存历史记录失败:', err)
    }
  },

  /**
   * 判断是否为URL
   */
  checkIsURL(text) {
    return /^https?:\/\//i.test(text) ||
           /^[a-zA-Z0-9][-a-zA-Z0-9]*\.[a-zA-Z]{2,}(\/\S*)?$/.test(text)
  },

  /**
   * 处理扫描结果
   */
  handleScanResult(result, scanType) {
    if (!result) return

    this.setData({
      scanResult: result.result || result,
      scanType: scanType || result.scanType || '',
      scanTypeText: SCAN_TYPE_MAP[scanType || result.scanType] || '条码/二维码',
      isURL: this.checkIsURL(result.result || result)
    })

    // 保存历史
    this.saveToHistory(result.result || result, scanType || result.scanType)
  },

  /**
   * 从相机扫描
   */
  async scanFromCamera() {
    try {
      const result = await scanQRCode(true)
      if (result) {
        this.handleScanResult(result, result.scanType)
      }
      // result === null 表示用户取消
    } catch (err) {
      console.error('扫描失败:', err)
      wx.showToast({ title: '扫描失败，请重试', icon: 'none' })
    }
  },

  /**
   * 从相册识别
   */
  async scanFromAlbum() {
    try {
      const result = await scanQRCode(false)
      if (result) {
        this.handleScanResult(result, result.scanType)
      }
    } catch (err) {
      console.error('识别失败:', err)
      wx.showToast({ title: '识别失败，请重试', icon: 'none' })
    }
  },

  /**
   * 通用扫描入口（点击大图标）
   */
  startScan() {
    // 默认使用相机扫描
    this.scanFromCamera()
  },

  /**
   * 复制扫描结果
   */
  copyResult() {
    if (!this.data.scanResult) return
    wx.setClipboardData({
      data: this.data.scanResult,
      success: () => {
        wx.showToast({ title: '已复制到剪贴板', icon: 'success' })
      }
    })
  },

  /**
   * 打开URL（内置浏览器）
   */
  openURL() {
    const url = this.data.scanResult
    if (!url || !this.data.isURL) return

    // 补全协议
    let targetURL = url
    if (!/^https?:\/\//i.test(targetURL)) {
      targetURL = 'https://' + targetURL
    }

    // 使用web-view打开（需要配置业务域名）或复制链接
    wx.setClipboardData({
      data: targetURL,
      success: () => {
        wx.showModal({
          title: '链接已复制',
          content: `链接已复制到剪贴板：\n${targetURL}\n\n小程序内无法直接打开外链，请粘贴到浏览器中访问。`,
          showCancel: false
        })
      }
    })
  },

  /**
   * 复制历史记录项
   */
  copyHistoryItem(e) {
    const text = e.currentTarget.dataset.text
    if (!text) return
    wx.setClipboardData({
      data: text,
      success: () => {
        wx.showToast({ title: '已复制', icon: 'success' })
      }
    })
  },

  /**
   * 清空历史记录
   */
  clearHistory() {
    wx.showModal({
      title: '清空历史',
      content: '确定要清空所有扫描历史吗？',
      success: (res) => {
        if (res.confirm) {
          this.setData({ scanHistory: [] })
          wx.setStorageSync('scan_history', [])
          wx.showToast({ title: '已清空', icon: 'success' })
        }
      }
    })
  }
})
