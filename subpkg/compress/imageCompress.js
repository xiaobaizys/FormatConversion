/**
 * subpkg/compress/imageCompress.js
 * 图片压缩页面逻辑
 */

import { formatFileSize, saveImageToAlbum, chooseImage } from '../../utils/fileHelper'
import { compressImage, formatCompressRatio } from '../../utils/imageHelper'

Page({
  data: {
    images: [],           // 图片列表 [{path, size, sizeText, compressed, compressedPath, compressedSize, compressedSizeText, ratioText}]
    quality: 70,          // 压缩质量 10-100
    maxWidth: 1920,       // 最大宽度（0=不限制）
    maxHeight: 1920,      // 最大高度（0=不限制）
    compressing: false,   // 是否正在压缩
    hasCompressed: false  // 是否有已压缩的图片
  },

  /**
   * 选择图片
   */
  async selectImages() {
    try {
      const files = await chooseImage(9, ['album', 'camera'])
      if (!files || files.length === 0) return

      const newImages = files.map((f) => ({
        path: f.tempFilePath,
        size: f.size || 0,
        sizeText: formatFileSize(f.size || 0),
        compressed: false,
        compressedPath: '',
        compressedSize: 0,
        compressedSizeText: '',
        ratioText: ''
      }))
      this.setData({ images: newImages, hasCompressed: false })
    } catch (err) {
      console.error('选择图片失败:', err)
      wx.showToast({ title: '选择图片失败', icon: 'none' })
    }
  },

  onQualityChange(e) { this.setData({ quality: e.detail.value }) },
  onMaxWidthChange(e) { this.setData({ maxWidth: e.detail.value }) },
  onMaxHeightChange(e) { this.setData({ maxHeight: e.detail.value }) },

  /**
   * 开始压缩
   */
  async startCompress() {
    const { images, quality, maxWidth, maxHeight } = this.data
    if (images.length === 0) return

    this.setData({ compressing: true })

    const updatedImages = [...images]
    let successCount = 0

    for (let i = 0; i < updatedImages.length; i++) {
      if (updatedImages[i].compressed) {
        successCount++
        continue
      }

      wx.showLoading({
        title: `压缩中 ${i + 1}/${updatedImages.length}`,
        mask: true
      })

      try {
        const result = await compressImage(updatedImages[i].path, {
          quality: quality / 100,
          maxWidth: maxWidth || 0,
          maxHeight: maxHeight || 0,
          canvasId: 'compressCanvas'
        })

        updatedImages[i] = {
          ...updatedImages[i],
          compressed: true,
          compressedPath: result.tempFilePath,
          compressedSize: result.compressedSize,
          compressedSizeText: formatFileSize(result.compressedSize),
          ratioText: formatCompressRatio(result.originalSize, result.compressedSize)
        }
        successCount++
      } catch (err) {
        console.error(`压缩第 ${i + 1} 张图片失败:`, err)
        // 标记为失败但继续处理其他图片
        updatedImages[i] = {
          ...updatedImages[i],
          compressed: true,
          compressedPath: '',
          compressedSize: 0,
          compressedSizeText: '压缩失败',
          ratioText: ''
        }
      }
    }

    wx.hideLoading()

    this.setData({
      images: updatedImages,
      compressing: false,
      hasCompressed: successCount > 0
    })

    wx.showToast({
      title: `成功压缩 ${successCount}/${updatedImages.length} 张`,
      icon: 'success'
    })
  },

  /**
   * 预览所有压缩后的图片
   */
  previewAll() {
    const compressedPaths = this.data.images
      .filter(img => img.compressed && img.compressedPath)
      .map(img => img.compressedPath)

    if (compressedPaths.length === 0) {
      wx.showToast({ title: '没有可预览的图片', icon: 'none' })
      return
    }

    wx.previewImage({
      urls: compressedPaths,
      current: compressedPaths[0]
    })
  },

  /**
   * 保存所有压缩图片到相册
   */
  async saveAll() {
    const compressedImages = this.data.images.filter(
      img => img.compressed && img.compressedPath
    )

    if (compressedImages.length === 0) {
      wx.showToast({ title: '没有可保存的图片', icon: 'none' })
      return
    }

    wx.showLoading({ title: `保存中 0/${compressedImages.length}`, mask: true })

    let successCount = 0
    for (let i = 0; i < compressedImages.length; i++) {
      wx.showLoading({ title: `保存中 ${i + 1}/${compressedImages.length}`, mask: true })
      try {
        await saveImageToAlbum(compressedImages[i].compressedPath)
        successCount++
      } catch (err) {
        // 单张保存失败继续下一张
        console.error('保存失败:', err)
      }
    }

    wx.hideLoading()
    wx.showToast({
      title: `已保存 ${successCount}/${compressedImages.length} 张`,
      icon: 'success'
    })
  }
})
