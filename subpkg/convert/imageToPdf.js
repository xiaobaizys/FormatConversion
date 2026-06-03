/**
 * subpkg/convert/imageToPdf.js
 * 图片转 PDF 页面逻辑
 */

import { saveArrayBufferToFile, openDocument, chooseImage } from '../../utils/fileHelper'
import { imagesToPDF } from '../../utils/convertHelper'

Page({
  data: {
    images: [],         // 已选图片数组 [{path, name?, size?}]
    converting: false,  // 是否正在转换
    resultPath: '',     // 结果 PDF 路径
    resultFileName: ''  // 结果文件名
  },

  /**
   * 从相册选择图片
   */
  async selectFromAlbum() {
    try {
      const files = await chooseImage(20, ['album'])
      if (!files || files.length === 0) return

      const newImages = files.map((f) => ({
        path: f.tempFilePath,
        size: f.size || 0
      }))
      this.setData({
        images: [...this.data.images, ...newImages],
        resultPath: ''
      })
    } catch (err) {
      console.error('选择图片失败:', err)
      wx.showToast({ title: '选择图片失败', icon: 'none' })
    }
  },

  /**
   * 拍照
   */
  async selectFromCamera() {
    try {
      const files = await chooseImage(1, ['camera'])
      if (!files || files.length === 0) return

      const newImages = files.map((f) => ({
        path: f.tempFilePath,
        size: f.size || 0
      }))
      this.setData({
        images: [...this.data.images, ...newImages],
        resultPath: ''
      })
    } catch (err) {
      console.error('拍照失败:', err)
      wx.showToast({ title: '拍照失败', icon: 'none' })
    }
  },

  /**
   * 移除图片
   */
  removeImage(e) {
    const index = e.currentTarget.dataset.index
    const images = [...this.data.images]
    images.splice(index, 1)
    this.setData({ images, resultPath: '' })
  },

  /**
   * 开始转换
   */
  async startConvert() {
    const { images } = this.data
    if (images.length === 0) {
      wx.showToast({ title: '请先选择图片', icon: 'none' })
      return
    }

    this.setData({ converting: true })
    wx.showLoading({ title: `正在转换 ${images.length} 张图片...`, mask: true })

    try {
      const pdfData = await imagesToPDF(images)

      const timestamp = Date.now()
      const fileName = `图片转PDF_${timestamp}.pdf`
      const savedPath = await saveArrayBufferToFile(pdfData.buffer, fileName)

      wx.hideLoading()
      this.setData({
        converting: false,
        resultPath: savedPath,
        resultFileName: fileName
      })

      wx.showToast({ title: '转换成功！', icon: 'success' })
    } catch (err) {
      wx.hideLoading()
      console.error('图片转PDF失败:', err)
      this.setData({ converting: false })

      wx.showModal({
        title: '转换失败',
        content: err.message || '未知错误，请重试',
        showCancel: false
      })
    }
  },

  /**
   * 打开结果
   */
  openResult() {
    if (this.data.resultPath) {
      openDocument(this.data.resultPath)
    }
  },

  /**
   * 分享结果
   */
  shareResult() {
    if (!this.data.resultPath) return
    wx.shareFileMessage({
      filePath: this.data.resultPath,
      fileName: this.data.resultFileName,
      fail: (err) => {
        console.error('分享失败:', err)
        wx.showToast({ title: '分享失败', icon: 'none' })
      }
    })
  }
})
