/**
 * subpkg/pdf/extract.js - 笑声文档工具箱 · PDF页面提取
 */

import { chooseFile, formatFileSize, saveArrayBufferToFile, openDocument, readFileAsArrayBuffer } from '../../utils/fileHelper'

let PDFLib = null
const loadPDFLib = async () => {
  if (PDFLib) return PDFLib
  PDFLib = require('../../libs/pdf-lib.min.js')
  return PDFLib
}

Page({
  data: {
    fileInfo: null, pageInput: '', parsedPages: [], displayPages: '',
    pageError: '', canExtract: false, extracting: false,
    resultPath: '', resultFileName: ''
  },

  async selectFile() {
    try {
      const files = await chooseFile('file', 1, ['pdf'])
      if (!files || files.length === 0) return
      const file = files[0]
      wx.showLoading({ title: '读取PDF中...', mask: true })
      try {
        const { PDFDocument } = await loadPDFLib()
        const arrayBuffer = await readFileAsArrayBuffer(file.path)
        const pdf = await PDFDocument.load(arrayBuffer)
        const pageCount = pdf.getPageCount()
        wx.hideLoading()
        this.setData({
          fileInfo: { path: file.path, name: file.name || '未命名.pdf', size: file.size || 0, sizeText: formatFileSize(file.size || 0), pageCount },
          pageInput: '', parsedPages: [], displayPages: '', pageError: '', canExtract: false, resultPath: '', resultFileName: ''
        })
        wx.showToast({ title: `共 ${pageCount} 页`, icon: 'success' })
      } catch (err) {
        wx.hideLoading()
        wx.showToast({ title: '无法读取PDF', icon: 'none' })
      }
    } catch (err) { console.error('选择文件失败:', err) }
  },

  onPageInput(e) {
    const input = e.detail.value.trim()
    const totalPages = this.data.fileInfo ? this.data.fileInfo.pageCount : 0
    let parsedPages = [], displayPages = '', pageError = '', canExtract = false

    if (input) {
      try {
        const parts = input.split(',').map(s => s.trim()).filter(s => s)
        const pageSet = new Set()
        for (const part of parts) {
          if (part.includes('-')) {
            const [start, end] = part.split('-').map(Number)
            if (isNaN(start) || isNaN(end)) throw new Error(`无法解析："${part}"`)
            if (start < 1 || start > end) throw new Error(`页码范围错误："${part}"`)
            for (let i = start; i <= end; i++) pageSet.add(i)
          } else {
            const num = parseInt(part, 10)
            if (isNaN(num)) throw new Error(`无法解析："${part}"`)
            if (num < 1) throw new Error(`页码从1开始`)
            pageSet.add(num)
          }
        }
        parsedPages = Array.from(pageSet).sort((a, b) => a - b)
        if (totalPages > 0) {
          const invalid = parsedPages.filter(n => n > totalPages)
          if (invalid.length > 0) pageError = `页码 ${invalid.slice(0, 5).join(',')}${invalid.length > 5 ? '...' : ''} 超出范围（共${totalPages}页）`
        }
        displayPages = parsedPages.length <= 20 ? parsedPages.join(', ') : parsedPages.slice(0, 10).join(', ') + ` ... 共 ${parsedPages.length} 页`
        canExtract = parsedPages.length > 0 && !pageError
      } catch (err) { pageError = err.message }
    }
    this.setData({ pageInput: input, parsedPages, displayPages, pageError, canExtract })
  },

  async startExtract() {
    const { fileInfo, parsedPages } = this.data
    if (!fileInfo || parsedPages.length === 0) return
    this.setData({ extracting: true })
    wx.showLoading({ title: '正在提取页面...', mask: true })
    try {
      const { PDFDocument } = await loadPDFLib()
      const arrayBuffer = await readFileAsArrayBuffer(fileInfo.path)
      const sourcePdf = await PDFDocument.load(arrayBuffer)
      const newPdf = await PDFDocument.create()
      const indices = parsedPages.map(n => n - 1)
      const pages = await newPdf.copyPages(sourcePdf, indices)
      pages.forEach(p => newPdf.addPage(p))
      const data = await newPdf.save()
      const fileName = `提取页面_${Date.now()}.pdf`
      const savedPath = await saveArrayBufferToFile(data.buffer, fileName)
      wx.hideLoading()
      this.setData({ extracting: false, resultPath: savedPath, resultFileName: fileName })
      wx.showToast({ title: '✅ 提取成功！', icon: 'success' })
    } catch (err) {
      wx.hideLoading()
      console.error('页面提取失败:', err)
      this.setData({ extracting: false })
      wx.showModal({ title: '提取失败', content: err.message || '未知错误', showCancel: false })
    }
  },

  openResult() { if (this.data.resultPath) openDocument(this.data.resultPath) },
  shareResult() {
    if (!this.data.resultPath) return
    wx.shareFileMessage({ filePath: this.data.resultPath, fileName: this.data.resultFileName, fail: err => { wx.showToast({ title: '分享失败', icon: 'none' }) } })
  }
})
