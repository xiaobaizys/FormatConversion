/**
 * utils/pdfHelper.js
 * PDF 处理工具封装
 * 基于 pdf-lib 库，提供 PDF 合并、拆分、页面提取等功能
 *
 * 【使用前准备】
 * 用户需将 pdf-lib.min.js 放入 miniprogram/libs/ 目录
 * 安装方式：npm install pdf-lib
 * 复制路径：node_modules/pdf-lib/dist/pdf-lib.min.js -> miniprogram/libs/pdf-lib.min.js
 */

import { readFileAsArrayBuffer } from './fileHelper'

// 懒加载 pdf-lib（避免主包体积过大）
let PDFLib = null

/**
 * 加载 pdf-lib 库（懒加载，仅在使用时引入）
 * @returns {Promise<object>} PDFLib 模块
 */
const loadPDFLib = async () => {
  if (PDFLib) return PDFLib
  try {
    // 用户需将 pdf-lib.min.js 放入 libs 目录
    PDFLib = require('../libs/pdf-lib.min.js')
    return PDFLib
  } catch (err) {
    console.error('pdf-lib 加载失败，请确认已将 pdf-lib.min.js 放入 miniprogram/libs/ 目录', err)
    throw new Error('PDF库加载失败，请检查 libs/pdf-lib.min.js 是否存在')
  }
}

/**
 * 合并多个 PDF 文件
 * @param {Array<string>} filePaths - PDF 文件临时路径数组
 * @returns {Promise<Uint8Array>} 合并后的 PDF 数据
 */
export const mergePDFs = async (filePaths) => {
  if (!filePaths || filePaths.length < 2) {
    throw new Error('请至少选择2个PDF文件进行合并')
  }

  const { PDFDocument } = await loadPDFLib()
  const mergedPdf = await PDFDocument.create()

  for (let i = 0; i < filePaths.length; i++) {
    const path = filePaths[i]
    try {
      const arrayBuffer = await readFileAsArrayBuffer(path)
      const pdf = await PDFDocument.load(arrayBuffer)
      const pageIndices = pdf.getPageIndices()
      const pages = await mergedPdf.copyPages(pdf, pageIndices)
      pages.forEach((page) => mergedPdf.addPage(page))
    } catch (err) {
      throw new Error(`处理第 ${i + 1} 个PDF文件失败：${err.message}`)
    }
  }

  return await mergedPdf.save()
}

/**
 * 提取 PDF 指定页面
 * @param {string} filePath - PDF 文件临时路径
 * @param {Array<number>} pageNumbers - 要提取的页码数组（从1开始），如 [1, 3, 5]
 * @returns {Promise<Uint8Array>} 提取后的 PDF 数据
 */
export const extractPages = async (filePath, pageNumbers) => {
  if (!pageNumbers || pageNumbers.length === 0) {
    throw new Error('请指定要提取的页码')
  }

  const { PDFDocument } = await loadPDFLib()
  const arrayBuffer = await readFileAsArrayBuffer(filePath)
  const sourcePdf = await PDFDocument.load(arrayBuffer)
  const totalPages = sourcePdf.getPageCount()

  // 验证页码范围
  const invalidPages = pageNumbers.filter((n) => n < 1 || n > totalPages)
  if (invalidPages.length > 0) {
    throw new Error(`页码超出范围：${invalidPages.join(', ')}（共 ${totalPages} 页）`)
  }

  const newPdf = await PDFDocument.create()
  // 页码从1开始转为0开始的索引
  const indices = pageNumbers.map((n) => n - 1)
  const pages = await newPdf.copyPages(sourcePdf, indices)
  pages.forEach((page) => newPdf.addPage(page))

  return await newPdf.save()
}

/**
 * 拆分 PDF（按固定页数拆分为多个文件）
 * @param {string} filePath - PDF 文件临时路径
 * @param {number} pagesPerFile - 每个文件包含的页数
 * @returns {Promise<Array<{data: Uint8Array, startPage: number, endPage: number}>>}
 *   拆分后的 PDF 数据数组，每项包含数据和页码范围
 */
export const splitPDF = async (filePath, pagesPerFile) => {
  if (!pagesPerFile || pagesPerFile < 1) {
    throw new Error('每份页数必须大于0')
  }

  const { PDFDocument } = await loadPDFLib()
  const arrayBuffer = await readFileAsArrayBuffer(filePath)
  const sourcePdf = await PDFDocument.load(arrayBuffer)
  const totalPages = sourcePdf.getPageCount()

  if (pagesPerFile >= totalPages) {
    throw new Error(`每份页数(${pagesPerFile})不能大于等于总页数(${totalPages})`)
  }

  const results = []
  const totalParts = Math.ceil(totalPages / pagesPerFile)

  for (let i = 0; i < totalParts; i++) {
    const startIdx = i * pagesPerFile
    const endIdx = Math.min(startIdx + pagesPerFile, totalPages)
    const indices = []
    for (let j = startIdx; j < endIdx; j++) {
      indices.push(j)
    }

    const newPdf = await PDFDocument.create()
    const pages = await newPdf.copyPages(sourcePdf, indices)
    pages.forEach((page) => newPdf.addPage(page))
    const data = await newPdf.save()

    results.push({
      data: data,
      startPage: startIdx + 1,
      endPage: endIdx
    })
  }

  return results
}

/**
 * 获取 PDF 文件总页数
 * @param {string} filePath - PDF 文件临时路径
 * @returns {Promise<number>} 总页数
 */
export const getPDFPageCount = async (filePath) => {
  const { PDFDocument } = await loadPDFLib()
  const arrayBuffer = await readFileAsArrayBuffer(filePath)
  const pdf = await PDFDocument.load(arrayBuffer)
  return pdf.getPageCount()
}
