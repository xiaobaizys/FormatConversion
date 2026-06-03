/**
 * subpkg/qrcode/generate.js
 * 二维码生成页面逻辑
 */

import { generateQRCode, exportQRCodeToImage } from '../../utils/qrcodeHelper'
import { saveImageToAlbum } from '../../utils/fileHelper'

Page({
  data: {
    inputText: '',        // 用户输入的内容
    generating: false,    // 是否正在生成
    showQRCode: false,    // 是否显示二维码
    canvasSize: 260       // Canvas 尺寸（px）
  },

  /**
   * 页面卸载时清理
   */
  onUnload() {
    this.setData({ showQRCode: false })
  },

  /**
   * 文本输入
   */
  onTextInput(e) {
    const text = e.detail.value
    this.setData({
      inputText: text,
      // 修改内容后隐藏旧二维码
      showQRCode: false
    })
  },

  /**
   * 生成二维码
   */
  async generate() {
    const text = this.data.inputText.trim()
    if (!text) {
      wx.showToast({ title: '请输入二维码内容', icon: 'none' })
      return
    }

    // 检查内容长度（weapp-qrcode 有长度限制）
    if (text.length > 500) {
      wx.showToast({ title: '内容过长，请控制在500字以内', icon: 'none' })
      return
    }

    this.setData({ generating: true })

    wx.showLoading({ title: '生成中...', mask: true })

    try {
      await generateQRCode('qrcodeCanvas', text, this.data.canvasSize)

      wx.hideLoading()
      this.setData({
        generating: false,
        showQRCode: true
      })

      wx.showToast({ title: '生成成功', icon: 'success' })
    } catch (err) {
      wx.hideLoading()
      console.error('二维码生成失败:', err)
      this.setData({ generating: false })

      wx.showModal({
        title: '生成失败',
        content: err.message || '未知错误，请确认已安装 weapp-qrcode 库',
        showCancel: false
      })
    }
  },

  /**
   * 保存二维码到相册
   */
  async saveQRCode() {
    try {
      wx.showLoading({ title: '保存中...', mask: true })

      const imagePath = await exportQRCodeToImage(
        'qrcodeCanvas',
        this.data.canvasSize,
        this.data.canvasSize
      )

      wx.hideLoading()
      await saveImageToAlbum(imagePath)
    } catch (err) {
      wx.hideLoading()
      console.error('保存二维码失败:', err)
      wx.showToast({ title: '保存失败，请重试', icon: 'none' })
    }
  },

  /**
   * 重新生成（清空状态）
   */
  regenerate() {
    this.setData({
      inputText: '',
      showQRCode: false
    })
  },

  /**
   * 长按二维码保存（使用 Canvas 长按事件）
   */
  onLongPressCanvas() {
    wx.showActionSheet({
      itemList: ['保存到相册'],
      success: (res) => {
        if (res.tapIndex === 0) {
          this.saveQRCode()
        }
      }
    })
  }
})
