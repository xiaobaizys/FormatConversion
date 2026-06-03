/**
 * subpkg/pdf/merge.js - 笑声文档工具箱 · PDF合并
 */

import { chooseFile, formatFileSize, saveArrayBufferToFile, openDocument } from '../../utils/fileHelper'
import { mergePDFs } from '../../utils/pdfHelper'
import { readFileAsArrayBuffer } from '../../utils/fileHelper'

let PDFLib = null
const loadPDFLib = async () => {
  if (PDFLib) return PDFLib
  PDFLib = require('../../libs/pdf-lib.min.js')
  return PDFLib
}

Page({
  data: {
    files: [],
    merging: false,
    progress: 0,
    currentStep: 0,
    resultPath: '',
    resultFileName: ''
  },

  async selectFiles() {
    try {
      const selected = await chooseFile('file', 20, ['pdf'])
      if (!selected || selected.length === 0) return

      const newFiles = selected.map(f => ({
        path: f.path,
        name: f.name || '未命名文件.pdf',
        size: f.size || 0,
        sizeText: formatFileSize(f.size || 0)
      }))

      const allFiles = [...this.data.files, ...newFiles]
      this.setData({ files: allFiles, resultPath: '' })

      if (allFiles.length === 1) {
        wx.showToast({ title: '请继续选择，至少需要2个文件', icon: 'none', duration: 2000 })
      }
    } catch (err) {
      console.error('选择文件失败:', err)
      wx.showToast({ title: '选择文件失败', icon: 'none' })
    }
  },

  moveUp(e) {
    const index = e.currentTarget.dataset.index
    if (index === 0) return
    const files = [...this.data.files]
    ;[files[index - 1], files[index]] = [files[index], files[index - 1]]
    this.setData({ files, resultPath: '' })
  },

  moveDown(e) {
    const index = e.currentTarget.dataset.index
    if (index >= this.data.files.length - 1) return
    const files = [...this.data.files]
    ;[files[index], files[index + 1]] = [files[index + 1], files[index]]
    this.setData({ files, resultPath: '' })
  },

  removeFile(e) {
    const index = e.currentTarget.dataset.index
    const files = [...this.data.files]
    files.splice(index, 1)
    this.setData({ files, resultPath: '' })
  },

  async startMerge() {
    const { files } = this.data
    if (files.length < 2) return

    this.setData({ merging: true, progress: 0, currentStep: 0 })

    wx.showLoading({ title: '准备合并...', mask: true })

    try {
      const { PDFDocument } = await loadPDFLib()
      const mergedPdf = await PDFDocument.create()

      for (let i = 0; i < files.length; i++) {
        // 更新进度
        const percent = Math.round((i / files.length) * 100)
        const stepMsg = `${i + 1} / ${files.length}`
        wx.showLoading({ title: `合并中 ${stepMsg}`, mask: true })
        this.setData({
          progress: percent,
          currentStep: i + 1
        })

        try {
          const arrayBuffer = await readFileAsArrayBuffer(files[i].path)
          const pdf = await PDFDocument.load(arrayBuffer)
          const pages = await mergedPdf.copyPages(pdf, pdf.getPageIndices())
          pages.forEach(page => mergedPdf.addPage(page))
        } catch (err) {
          throw new Error(`处理第 ${i + 1} 个文件失败：${err.message}`)
        }
      }

      // 100%
      this.setData({ progress: 100, currentStep: files.length })
      wx.showLoading({ title: '保存文件中...', mask: true })

      const mergedData = await mergedPdf.save()
      const timestamp = Date.now()
      const fileName = `合并文档_${timestamp}.pdf`
      const savedPath = await saveArrayBufferToFile(mergedData.buffer, fileName)

      wx.hideLoading()
      this.setData({
        merging: false,
        progress: 100,
        resultPath: savedPath,
        resultFileName: fileName
      })

      wx.showToast({ title: '✅ 合并成功！', icon: 'success' })
    } catch (err) {
      wx.hideLoading()
      console.error('PDF合并失败:', err)
      this.setData({ merging: false })

      wx.showModal({
        title: '合并失败',
        content: err.message || '未知错误，请检查所选文件是否为有效PDF',
        showCancel: false
      })
    }
  },

  openResult() {
    if (this.data.resultPath) openDocument(this.data.resultPath)
  },

  shareResult() {
    if (!this.data.resultPath) return
    wx.shareFileMessage({
      filePath: this.data.resultPath,
      fileName: this.data.resultFileName,
      fail: err => {
        console.error('分享失败:', err)
        wx.showToast({ title: '分享失败', icon: 'none' })
      }
    })
  }
})
