/**
 * subpkg/hash/fileHash.js
 * 文件哈希校验页面逻辑
 */

import { chooseFile, formatFileSize } from '../../utils/fileHelper'
import { getFileMD5Auto, md5ToUpper } from '../../utils/hashHelper'

Page({
  data: {
    fileInfo: null,       // 选择的文件信息
    calculating: false,   // 是否正在计算
    progress: 0,          // 计算进度 0-100
    hashResult: null,     // 计算结果 {lower, upper, elapsed}
    compareInput: '',     // 手动对比输入
    compareResult: ''     // 对比结果：'match' | 'mismatch' | ''
  },

  /**
   * 选择文件
   */
  async selectFile() {
    try {
      const files = await chooseFile('file', 1)
      if (!files || files.length === 0) return

      const file = files[0]
      const fileSize = file.size || 0

      this.setData({
        fileInfo: {
          path: file.path,
          name: file.name || '未命名文件',
          size: fileSize,
          sizeText: formatFileSize(fileSize),
          isLarge: fileSize > 10 * 1024 * 1024 // 超过10MB标记为大文件
        },
        hashResult: null,
        progress: 0,
        compareInput: '',
        compareResult: ''
      })
    } catch (err) {
      console.error('选择文件失败:', err)
    }
  },

  /**
   * 开始计算 MD5
   */
  async startCalculate() {
    const { fileInfo } = this.data
    if (!fileInfo) return

    this.setData({ calculating: true, progress: 0, hashResult: null })

    const startTime = Date.now()

    try {
      // 如果没有进度回调（小文件），手动设置100%
      let hasProgressUpdate = false
      const md5 = await getFileMD5Auto(fileInfo.path, (percent) => {
        hasProgressUpdate = true
        this.setData({ progress: parseFloat(percent) })
      })

      // 小文件一次性读取，无进度更新时直接100%
      if (!hasProgressUpdate) {
        this.setData({ progress: 100 })
      }

      const elapsed = ((Date.now() - startTime) / 1000).toFixed(2)

      this.setData({
        calculating: false,
        progress: 100,
        hashResult: {
          lower: md5,
          upper: md5ToUpper(md5),
          elapsed: elapsed
        }
      })

      // 重新检查对比
      this.recheckCompare(md5)

      wx.showToast({ title: '计算完成', icon: 'success' })
    } catch (err) {
      console.error('MD5计算失败:', err)
      this.setData({ calculating: false, progress: 0 })

      wx.showModal({
        title: '计算失败',
        content: err.message || '未知错误，请确认文件可读且spark-md5库已正确安装',
        showCancel: false
      })
    }
  },

  /**
   * 复制小写 MD5
   */
  copyLower() {
    if (!this.data.hashResult) return
    wx.setClipboardData({
      data: this.data.hashResult.lower,
      success: () => wx.showToast({ title: '已复制（小写）', icon: 'success' })
    })
  },

  /**
   * 复制大写 MD5
   */
  copyUpper() {
    if (!this.data.hashResult) return
    wx.setClipboardData({
      data: this.data.hashResult.upper,
      success: () => wx.showToast({ title: '已复制（大写）', icon: 'success' })
    })
  },

  /**
   * 手动对比输入
   */
  onCompareInput(e) {
    const input = e.detail.value.trim()
    this.setData({ compareInput: input })

    if (this.data.hashResult) {
      this.recheckCompare(this.data.hashResult.lower, input)
    }
  },

  /**
   * 检查 MD5 是否匹配
   */
  recheckCompare(computedMD5, input) {
    const compareVal = input || this.data.compareInput
    if (!compareVal) {
      this.setData({ compareResult: '' })
      return
    }

    // 大小写不敏感对比
    const isMatch = compareVal.toLowerCase() === computedMD5.toLowerCase()
    this.setData({
      compareResult: isMatch ? 'match' : 'mismatch'
    })
  }
})
