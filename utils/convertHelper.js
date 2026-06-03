/**
 * utils/convertHelper.js
 * 格式转换工具封装（图片转 PDF）
 * 基于 pdf-lib 库
 *
 * 【使用前准备】
 * 用户需将 pdf-lib.min.js 放入 miniprogram/libs/ 目录
 * 安装方式：npm install pdf-lib
 * 复制路径：node_modules/pdf-lib/dist/pdf-lib.min.js -> miniprogram/libs/pdf-lib.min.js
 */

import { readFileAsArrayBuffer } from './fileHelper'

let PDFLib = null

/**
 * 加载 pdf-lib 库（懒加载）
 */
const loadPDFLib = async () => {
  if (PDFLib) return PDFLib
  try {
    PDFLib = require('../libs/pdf-lib.min.js')
    return PDFLib
  } catch (err) {
    throw new Error('pdf-lib 库加载失败，请确认已将 pdf-lib.min.js 放入 miniprogram/libs/ 目录')
  }
}

/**
 * 将多张图片合并转换为一个 PDF 文件
 * @param {Array<{path: string, name?: string}>} images - 图片信息数组
 *   - path: 图片临时路径
 *   - name: 图片文件名（可选，用于判断格式）
 * @returns {Promise<Uint8Array>} 生成的 PDF 数据
 */
export const imagesToPDF = async (images) => {
  if (!images || images.length === 0) {
    throw new Error('请至少选择1张图片')
  }

  const { PDFDocument } = await loadPDFLib()
  const pdfDoc = await PDFDocument.create()

  for (let i = 0; i < images.length; i++) {
    const img = images[i]
    const imgPath = typeof img === 'string' ? img : img.path
    const imgName = (typeof img === 'object' && img.name) ? img.name : imgPath

    try {
      const imgArrayBuffer = await readFileAsArrayBuffer(imgPath)

      // 根据文件扩展名或默认尝试判断图片格式
      const lowerName = imgName.toLowerCase()
      let image
      if (lowerName.endsWith('.png')) {
        image = await pdfDoc.embedPng(imgArrayBuffer)
      } else if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) {
        image = await pdfDoc.embedJpg(imgArrayBuffer)
      } else {
        // 尝试 PNG 嵌入，失败则尝试 JPG
        try {
          image = await pdfDoc.embedPng(imgArrayBuffer)
        } catch (e) {
          image = await pdfDoc.embedJpg(imgArrayBuffer)
        }
      }

      // 创建页面，尺寸与图片一致
      // 如果图片过大则按 A4 比例缩放
      let imgWidth = image.width
      let imgHeight = image.height
      const maxDim = 595 // A4宽度（点单位）
      if (imgWidth > maxDim) {
        const ratio = maxDim / imgWidth
        imgWidth = maxDim
        imgHeight = Math.round(imgHeight * ratio)
      }

      const page = pdfDoc.addPage([imgWidth, imgHeight])
      page.drawImage(image, {
        x: 0,
        y: 0,
        width: imgWidth,
        height: imgHeight
      })
    } catch (err) {
      throw new Error(`处理第 ${i + 1} 张图片失败：${err.message}`)
    }
  }

  return await pdfDoc.save()
}

/**
 * 单张图片转 PDF
 * @param {string} imagePath - 图片路径
 * @returns {Promise<Uint8Array>} PDF 数据
 */
export const imageToPDF = async (imagePath) => {
  return imagesToPDF([{ path: imagePath }])
}
