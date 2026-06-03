/**
 * utils/imageHelper.js
 * 图片压缩工具封装
 * 使用 Canvas API 重新绘制图片实现压缩
 *
 * 注意：使用旧版 Canvas API（canvas-id），需在页面 WXML 中放置隐藏 Canvas
 * <canvas canvas-id="compressCanvas" style="position:fixed;top:-9999px;left:-9999px;width:400px;height:400px;"></canvas>
 */

/**
 * 获取图片原始信息
 * @param {string} imagePath - 图片临时路径
 * @returns {Promise<{width: number, height: number, type: string, path: string, size: number}>}
 */
export const getImageInfo = (imagePath) => {
  return new Promise((resolve, reject) => {
    wx.getImageInfo({
      src: imagePath,
      success: (info) => {
        // 同时获取文件大小
        const fs = wx.getFileSystemManager()
        fs.stat({
          path: imagePath,
          success: (stat) => {
            resolve({
              width: info.width,
              height: info.height,
              type: info.type.toLowerCase(),
              path: info.path,
              size: stat.stats ? stat.stats.size : 0
            })
          },
          fail: () => {
            resolve({
              width: info.width,
              height: info.height,
              type: info.type.toLowerCase(),
              path: info.path,
              size: 0
            })
          }
        })
      },
      fail: reject
    })
  })
}

/**
 * 计算缩放后的尺寸
 * @param {number} origWidth - 原始宽度
 * @param {number} origHeight - 原始高度
 * @param {number} maxWidth - 最大宽度（0表示不限制）
 * @param {number} maxHeight - 最大高度（0表示不限制）
 * @returns {{width: number, height: number}}
 */
const calculateScaledSize = (origWidth, origHeight, maxWidth, maxHeight) => {
  let width = origWidth
  let height = origHeight

  if (maxWidth > 0 && width > maxWidth) {
    height = Math.round(height * (maxWidth / width))
    width = maxWidth
  }
  if (maxHeight > 0 && height > maxHeight) {
    width = Math.round(width * (maxHeight / height))
    height = maxHeight
  }

  return { width, height }
}

/**
 * 压缩单张图片
 * @param {string} imagePath - 原始图片临时路径
 * @param {object} options - 压缩选项
 *   - quality: 压缩质量 0-1（仅对 jpg 有效），默认 0.7
 *   - maxWidth: 最大宽度（保持比例），默认 1920
 *   - maxHeight: 最大高度，默认 1920
 *   - canvasId: Canvas 的 canvas-id，默认 'compressCanvas'
 * @returns {Promise<{tempFilePath: string, originalSize: number, compressedSize: number}>}
 */
export const compressImage = (imagePath, options = {}) => {
  const {
    quality = 0.7,
    maxWidth = 1920,
    maxHeight = 1920,
    canvasId = 'compressCanvas'
  } = options

  return new Promise((resolve, reject) => {
    // 获取原始图片信息
    wx.getImageInfo({
      src: imagePath,
      success: (info) => {
        const originalSize = info.size || 0
        const { width, height } = calculateScaledSize(
          info.width, info.height, maxWidth, maxHeight
        )

        // 创建 Canvas 绘制上下文（旧版 API）
        const ctx = wx.createCanvasContext(canvasId)

        // 设置 Canvas 实际大小
        // 注意：旧版 API 需要在 WXML 中预定义 Canvas 大小
        ctx.drawImage(imagePath, 0, 0, width, height)

        // 延迟执行绘制（确保图片加载完成）
        ctx.draw(false, () => {
          // 短暂延迟确保绘制完成
          setTimeout(() => {
            // 导出为图片
            // 注意：quality 参数对于 png 无效
            const outputType = info.type === 'png' ? 'jpg' : 'jpg'
            wx.canvasToTempFilePath({
              canvasId: canvasId,
              destWidth: width,
              destHeight: height,
              fileType: outputType,
              quality: Math.round(quality * 100), // 范围 0-100
              success: (res) => {
                // 获取压缩后文件大小
                const fs = wx.getFileSystemManager()
                fs.stat({
                  path: res.tempFilePath,
                  success: (stat) => {
                    resolve({
                      tempFilePath: res.tempFilePath,
                      originalSize: originalSize,
                      compressedSize: stat.stats ? stat.stats.size : 0,
                      originalWidth: info.width,
                      originalHeight: info.height,
                      compressedWidth: width,
                      compressedHeight: height
                    })
                  },
                  fail: () => {
                    resolve({
                      tempFilePath: res.tempFilePath,
                      originalSize: originalSize,
                      compressedSize: 0,
                      originalWidth: info.width,
                      originalHeight: info.height,
                      compressedWidth: width,
                      compressedHeight: height
                    })
                  }
                })
              },
              fail: (err) => reject(new Error(`图片导出失败：${err.errMsg}`))
            })
          }, 300)
        })
      },
      fail: (err) => reject(new Error(`获取图片信息失败：${err.errMsg}`))
    })
  })
}

/**
 * 批量压缩图片
 * @param {Array<string>} imagePaths - 原始图片路径数组
 * @param {object} options - 同 compressImage 的 options
 * @param {function} onProgress - 进度回调 (index, total, currentResult)
 * @returns {Promise<Array>} 压缩结果数组
 */
export const compressImages = async (imagePaths, options = {}, onProgress) => {
  if (!imagePaths || imagePaths.length === 0) {
    return []
  }

  const results = []
  for (let i = 0; i < imagePaths.length; i++) {
    try {
      const result = await compressImage(imagePaths[i], options)
      results.push({ ...result, success: true })
      onProgress && onProgress(i + 1, imagePaths.length, result)
    } catch (err) {
      results.push({ success: false, error: err.message, index: i })
      onProgress && onProgress(i + 1, imagePaths.length, null)
    }
  }

  return results
}

/**
 * 格式化压缩比
 * @param {number} originalSize - 原始大小（字节）
 * @param {number} compressedSize - 压缩后大小（字节）
 * @returns {string} 压缩率描述
 */
export const formatCompressRatio = (originalSize, compressedSize) => {
  if (originalSize === 0) return '-'
  const ratio = ((1 - compressedSize / originalSize) * 100).toFixed(1)
  return ratio > 0 ? `减小 ${ratio}%` : '无变化'
}
