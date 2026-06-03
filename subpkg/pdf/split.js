/**
 * subpkg/pdf/split.js - 笑声文档工具箱 · PDF拆分
 */

import { chooseFile, formatFileSize, saveArrayBufferToFile, openDocument, readFileAsArrayBuffer } from '../../utils/fileHelper'
import { getPDFPageCount } from '../../utils/pdfHelper'

let PDFLib = null
const loadPDFLib = async () => {
  if (PDFLib) return PDFLib
  PDFLib = require('../../libs/pdf-lib.min.js')
  return PDFLib
}

Page({
  data: {
    fileInfo: null, pagesPerFile: '', pagesPerFileNum: 0, splitCount: 0,
    canSplit: false, splitting: false, progress: 0, currentStep: 0, results: []
  },

  async selectFile() {
    try {
      const files = await chooseFile('file', 1, ['pdf'])
      if (!files || files.length === 0) return
      const file = files[0]
      wx.showLoading({ title: '读取PDF信息...', mask: true })
      try {
        const pageCount = await getPDFPageCount(file.path)
        wx.hideLoading()
        this.setData({
          fileInfo: { path: file.path, name: file.name || '未命名.pdf', size: file.size || 0, sizeText: formatFileSize(file.size || 0), pageCount },
          pagesPerFile: '', pagesPerFileNum: 0, splitCount: 0, canSplit: false, results: []
        })
        wx.showToast({ title: `检测到 ${pageCount} 页`, icon: 'success' })
      } catch (err) {
        wx.hideLoading()
        wx.showToast({ title: '无法读取PDF文件', icon: 'none' })
      }
    } catch (err) { console.error('选择文件失败:', err) }
  },

  onPagesInput(e) {
    const val = e.detail.value
    const num = parseInt(val, 10)
    let splitCount = 0, canSplit = false
    if (num > 0 && this.data.fileInfo) {
      const total = this.data.fileInfo.pageCount
      if (num < total) { splitCount = Math.ceil(total / num); canSplit = true }
    }
    this.setData({ pagesPerFile: val, pagesPerFileNum: num || 0, splitCount, canSplit })
  },

  async startSplit() {
    const { fileInfo, pagesPerFileNum } = this.data
    if (!fileInfo || pagesPerFileNum < 1) return

    this.setData({ splitting: true, progress: 0, currentStep: 0 })

    try {
      const { PDFDocument } = await loadPDFLib()
      const arrayBuffer = await readFileAsArrayBuffer(fileInfo.path)
      const sourcePdf = await PDFDocument.load(arrayBuffer)
      const totalPages = sourcePdf.getPageCount()
      const totalParts = Math.ceil(totalPages / pagesPerFileNum)
      const results = []

      for (let i = 0; i < totalParts; i++) {
        const step = i + 1
        wx.showLoading({ title: `拆分中 ${step}/${totalParts}`, mask: true })
        this.setData({ progress: Math.round((i / totalParts) * 100), currentStep: step })

        const startIdx = i * pagesPerFileNum
        const endIdx = Math.min(startIdx + pagesPerFileNum, totalPages)
        const newPdf = await PDFDocument.create()
        const pages = await newPdf.copyPages(sourcePdf, Array.from({ length: endIdx - startIdx }, (_, j) => startIdx + j))
        pages.forEach(p => newPdf.addPage(p))
        const data = await newPdf.save()
        const fileName = `拆分_${startIdx + 1}-${endIdx}页.pdf`
        const localPath = await saveArrayBufferToFile(data.buffer, fileName)
        results.push({ startPage: startIdx + 1, endPage: endIdx, localPath, fileName })
      }

      wx.hideLoading()
      this.setData({ splitting: false, progress: 100, results })
      wx.showToast({ title: `已拆分为 ${results.length} 个文件`, icon: 'success' })
    } catch (err) {
      wx.hideLoading()
      console.error('PDF拆分失败:', err)
      this.setData({ splitting: false })
      wx.showModal({ title: '拆分失败', content: err.message || '未知错误', showCancel: false })
    }
  },

  openFile(e) { const path = e.currentTarget.dataset.path; if (path) openDocument(path) },
  shareFile(e) {
    const { path, name } = e.currentTarget.dataset
    wx.shareFileMessage({ filePath: path, fileName: name, fail: err => { console.error('分享失败:', err); wx.showToast({ title: '分享失败', icon: 'none' }) } })
  }
})
