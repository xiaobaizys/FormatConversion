/**
 * subpkg/excel/excelToJson.js
 * Excel 转 JSON 页面逻辑
 */

import { chooseFile, formatFileSize, saveTextToFile, openDocument } from '../../utils/fileHelper'
import { excelToJSON, getSheetNames } from '../../utils/excelHelper'

Page({
  data: {
    fileInfo: null,       // 选择的文件信息
    sheetNames: [],       // 工作表名称列表
    activeSheet: 0,       // 当前选中的工作表索引
    parsing: false,       // 是否正在解析
    jsonResult: null,     // 解析结果 {sheetName, data, headers, rowCount}
    previewJSON: '',      // JSON 预览文本（前10条）
    fullJSON: ''          // 完整 JSON 文本
  },

  /**
   * 选择 Excel 文件
   */
  async selectFile() {
    try {
      const files = await chooseFile('file', 1, ['xlsx', 'xls'])
      if (!files || files.length === 0) return

      const file = files[0]

      wx.showLoading({ title: '读取文件中...', mask: true })

      try {
        // 获取所有工作表名称
        const sheetNames = await getSheetNames(file.path)

        wx.hideLoading()

        this.setData({
          fileInfo: {
            path: file.path,
            name: file.name || '未命名',
            size: file.size || 0,
            sizeText: formatFileSize(file.size || 0)
          },
          sheetNames: sheetNames,
          activeSheet: 0,
          jsonResult: null,
          previewJSON: '',
          fullJSON: ''
        })

        if (sheetNames.length > 1) {
          wx.showToast({ title: `检测到 ${sheetNames.length} 个工作表`, icon: 'success' })
        }
      } catch (err) {
        wx.hideLoading()
        console.error('读取Excel失败:', err)
        wx.showModal({
          title: '读取失败',
          content: '无法读取该文件，请确认文件格式正确且未被损坏',
          showCancel: false
        })
      }
    } catch (err) {
      console.error('选择文件失败:', err)
    }
  },

  /**
   * 选择工作表
   */
  selectSheet(e) {
    const index = e.currentTarget.dataset.index
    this.setData({
      activeSheet: index,
      jsonResult: null,
      previewJSON: '',
      fullJSON: ''
    })
  },

  /**
   * 开始解析
   */
  async startParse() {
    const { fileInfo, activeSheet, sheetNames } = this.data
    if (!fileInfo) return

    this.setData({ parsing: true })
    wx.showLoading({ title: '解析Excel中...', mask: true })

    try {
      const sheetTarget = sheetNames.length > 0 ? sheetNames[activeSheet] : 0
      const result = await excelToJSON(fileInfo.path, sheetTarget)

      // 生成 JSON 字符串
      const fullJSONStr = JSON.stringify(result.data, null, 2)
      const previewData = result.data.slice(0, 10)
      const previewStr = JSON.stringify(previewData, null, 2)

      wx.hideLoading()
      this.setData({
        parsing: false,
        jsonResult: result,
        previewJSON: result.data.length > 10
          ? previewStr + `\n\n... 还有 ${result.data.length - 10} 条数据`
          : previewStr,
        fullJSON: fullJSONStr
      })

      wx.showToast({ title: `解析完成，共 ${result.rowCount} 条`, icon: 'success' })
    } catch (err) {
      wx.hideLoading()
      console.error('Excel解析失败:', err)
      this.setData({ parsing: false })

      wx.showModal({
        title: '解析失败',
        content: err.message || '未知错误，请确认文件未被损坏',
        showCancel: false
      })
    }
  },

  /**
   * 保存为 JSON 文件
   */
  async saveAsJSON() {
    if (!this.data.fullJSON) return

    try {
      wx.showLoading({ title: '保存中...', mask: true })

      const timestamp = Date.now()
      const fileName = `excel数据_${timestamp}.json`
      const savedPath = await saveTextToFile(this.data.fullJSON, fileName)

      wx.hideLoading()

      wx.showModal({
        title: '保存成功',
        content: `JSON 文件已保存：${fileName}`,
        confirmText: '打开文件',
        cancelText: '确定',
        success: (res) => {
          if (res.confirm) {
            openDocument(savedPath)
          }
        }
      })
    } catch (err) {
      wx.hideLoading()
      console.error('保存失败:', err)
      wx.showToast({ title: '保存失败', icon: 'none' })
    }
  },

  /**
   * 复制 JSON 到剪贴板
   */
  copyJSON() {
    if (!this.data.fullJSON) return

    wx.setClipboardData({
      data: this.data.fullJSON,
      success: () => {
        wx.showToast({ title: 'JSON 已复制到剪贴板', icon: 'success' })
      },
      fail: () => {
        // 数据过大时可能复制失败
        wx.showToast({ title: '数据过大，请保存为文件', icon: 'none' })
      }
    })
  }
})
