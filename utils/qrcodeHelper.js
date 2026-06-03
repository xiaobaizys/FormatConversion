/**
 * utils/qrcodeHelper.js
 * 二维码生成工具封装
 * 基于 weapp-qrcode 库
 *
 * 【使用前准备】
 * 用户需将 weapp-qrcode.js 放入 miniprogram/libs/ 目录
 * 获取方式：从 GitHub 下载 (https://github.com/yingye/weapp-qrcode)
 * 文件路径：miniprogram/libs/weapp-qrcode.js
 */

import { ensurePrivacyAuthorize } from './fileHelper'

/**
 * 生成二维码到指定 Canvas
 * @param {string} canvasId - Canvas 的 canvas-id 属性值
 * @param {string} text - 要编码的文本内容
 * @param {number} size - 二维码尺寸（像素），默认260
 * @param {string} foreground - 前景色，默认 '#000000'
 * @param {string} background - 背景色，默认 '#ffffff'
 * @returns {Promise<void>}
 */
export const generateQRCode = (canvasId, text, size = 260, foreground = '#000000', background = '#ffffff') => {
  return new Promise((resolve, reject) => {
    if (!text || text.trim() === '') {
      reject(new Error('二维码内容不能为空'))
      return
    }

    // 用户需将 weapp-qrcode.js 放入 libs 目录
    let drawQrcode
    try {
      drawQrcode = require('../libs/weapp-qrcode')
    } catch (err) {
      reject(new Error('weapp-qrcode 库加载失败，请确认已将 weapp-qrcode.js 放入 miniprogram/libs/ 目录'))
      return
    }

    drawQrcode({
      width: size,
      height: size,
      canvasId: canvasId,
      text: text,
      typeNumber: 8,        // 纠错级别：数字越大纠错能力越强（0-40）
      correctLevel: 3,      // 纠错等级：1(L) 2(M) 3(Q) 4(H)
      foreground: foreground,
      background: background,
      _this: null,
      success: () => resolve(),
      fail: (err) => reject(new Error(`二维码生成失败：${err}`))
    })
  })
}

/**
 * 扫描二维码/条形码（调用微信扫一扫）
 * @param {boolean} onlyFromCamera - 是否仅允许从相机扫码（false 则可从相册选取）
 * @returns {Promise<{result: string, scanType: string, charSet: string}>}
 */
export const scanQRCode = async (onlyFromCamera = false) => {
  // 先确保隐私授权
  try {
    await ensurePrivacyAuthorize()
  } catch (err) {
    wx.showToast({ title: err.message || '需要隐私授权', icon: 'none' })
    return null
  }

  return new Promise((resolve, reject) => {
    wx.scanCode({
      onlyFromCamera: onlyFromCamera,
      scanType: ['qrCode', 'barCode', 'datamatrix', 'pdf417'],
      success: (res) => {
        resolve({
          result: res.result,
          scanType: res.scanType,
          charSet: res.charSet || 'unknown'
        })
      },
      fail: (err) => {
        if (err.errMsg && err.errMsg.includes('cancel')) {
          resolve(null)
        } else {
          reject(err)
        }
      }
    })
  })
}

/**
 * 将二维码 Canvas 导出为临时图片路径
 * @param {string} canvasId - Canvas 的 canvas-id
 * @param {number} width - 导出宽度
 * @param {number} height - 导出高度
 * @returns {Promise<string>} 图片临时路径
 */
export const exportQRCodeToImage = (canvasId, width, height) => {
  return new Promise((resolve, reject) => {
    wx.canvasToTempFilePath({
      canvasId: canvasId,
      destWidth: width * 2,   // 2倍清晰度
      destHeight: height * 2,
      success: (res) => resolve(res.tempFilePath),
      fail: (err) => reject(new Error(`导出二维码失败：${err.errMsg}`))
    })
  })
}
