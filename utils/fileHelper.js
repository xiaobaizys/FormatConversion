/**
 * utils/fileHelper.js
 * 文件系统通用操作工具
 * 封装微信小程序 FileSystemManager 相关 API
 */

const fs = wx.getFileSystemManager()

/**
 * 确保隐私授权已通过（基础库 2.32.3+ 必需）
 * 在调用 chooseMessageFile / chooseMedia / scanCode 等隐私 API 之前调用
 * @returns {Promise<void>} 授权通过后 resolve，拒绝则 reject
 */
export const ensurePrivacyAuthorize = () => {
  return new Promise((resolve, reject) => {
    // 检查基础库是否支持隐私授权 API
    if (typeof wx.getPrivacySetting !== 'function') {
      // 旧版基础库，无需隐私授权流程，直接放行
      resolve()
      return
    }

    wx.getPrivacySetting({
      success: (res) => {
        console.log('隐私设置状态:', res)
        if (res.needAuthorization) {
          // 需要授权，触发隐私弹窗
          wx.requirePrivacyAuthorize({
            success: () => {
              console.log('隐私授权成功')
              resolve()
            },
            fail: (err) => {
              console.error('隐私授权失败:', err)
              // 用户拒绝授权
              reject(new Error('需要同意隐私协议才能使用此功能'))
            }
          })
        } else {
          // 已授权，直接放行
          resolve()
        }
      },
      fail: (err) => {
        console.error('获取隐私设置失败:', err)
        // 获取失败时尝试直接放行（兼容旧版本）
        resolve()
      }
    })
  })
}

/**
 * 格式化文件大小为可读字符串
 * @param {number} bytes - 文件字节数
 * @returns {string} 格式化后的大小字符串
 */
export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const k = 1024
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  const size = (bytes / Math.pow(k, i)).toFixed(i > 0 ? 2 : 0)
  return `${size} ${units[i]}`
}

/**
 * 检查文件是否过大（超过阈值）
 * @param {number} fileSize - 文件大小（字节）
 * @param {number} threshold - 阈值（字节），默认50MB
 * @returns {boolean}
 */
export const isLargeFile = (fileSize, threshold = 50 * 1024 * 1024) => {
  return fileSize > threshold
}

/**
 * 提示大文件警告
 * @param {number} fileSize - 文件大小（字节）
 * @returns {Promise<boolean>} 用户是否确认继续
 */
export const warnLargeFile = (fileSize) => {
  return new Promise((resolve) => {
    const sizeStr = formatFileSize(fileSize)
    wx.showModal({
      title: '大文件提示',
      content: `所选文件大小为 ${sizeStr}，处理可能需要较长时间，是否继续？`,
      confirmText: '继续',
      cancelText: '取消',
      success: (res) => resolve(res.confirm)
    })
  })
}

/**
 * 选择文件（从聊天记录）
 * @param {string} type - 文件类型：'file' | 'image' | 'video'
 * @param {number} count - 最大选择数量
 * @param {Array<string>} extension - 允许的文件扩展名，如 ['pdf', 'xlsx']
 * @returns {Promise<Array>} tempFiles 数组
 */
export const chooseFile = async (type = 'file', count = 1, extension = []) => {
  // 先确保隐私授权
  try {
    await ensurePrivacyAuthorize()
  } catch (err) {
    wx.showToast({ title: err.message || '需要隐私授权', icon: 'none' })
    return []
  }

  return new Promise((resolve, reject) => {
    wx.chooseMessageFile({
      count: count,
      type: type,
      extension: extension,
      success: (res) => {
        // 检查大文件
        const largeFiles = res.tempFiles.filter(
          f => isLargeFile(f.size || 0)
        )
        if (largeFiles.length > 0) {
          warnLargeFile(largeFiles[0].size).then((confirmed) => {
            resolve(confirmed ? res.tempFiles : [])
          })
        } else {
          resolve(res.tempFiles)
        }
      },
      fail: (err) => {
        // 用户取消不算错误
        if (err.errMsg && err.errMsg.includes('cancel')) {
          resolve([])
        } else {
          reject(err)
        }
      }
    })
  })
}

/**
 * 选择图片（从相册或拍照）
 * @param {number} count - 最大选择数量
 * @param {Array<string>} sourceType - 来源：['album'] | ['camera'] | ['album', 'camera']
 * @returns {Promise<Array>} tempFiles 数组（含 path 和 size）
 */
export const chooseImage = async (count = 1, sourceType = ['album', 'camera']) => {
  // 先确保隐私授权
  try {
    await ensurePrivacyAuthorize()
  } catch (err) {
    wx.showToast({ title: err.message || '需要隐私授权', icon: 'none' })
    return []
  }

  return new Promise((resolve, reject) => {
    wx.chooseMedia({
      count: count,
      mediaType: ['image'],
      sourceType: sourceType,
      success: (res) => resolve(res.tempFiles),
      fail: (err) => {
        if (err.errMsg && err.errMsg.includes('cancel')) {
          resolve([])
        } else {
          reject(err)
        }
      }
    })
  })
}

/**
 * 读取文件为 ArrayBuffer
 * @param {string} filePath - 文件临时路径
 * @returns {Promise<ArrayBuffer>}
 */
export const readFileAsArrayBuffer = (filePath) => {
  return new Promise((resolve, reject) => {
    fs.readFile({
      filePath: filePath,
      success: (res) => {
        // res.data 可能是 ArrayBuffer
        resolve(res.data)
      },
      fail: reject
    })
  })
}

/**
 * 读取文件为文本字符串
 * @param {string} filePath - 文件路径
 * @param {string} encoding - 编码格式，默认 'utf8'
 * @returns {Promise<string>}
 */
export const readFileAsText = (filePath, encoding = 'utf8') => {
  return new Promise((resolve, reject) => {
    fs.readFile({
      filePath: filePath,
      encoding: encoding,
      success: (res) => resolve(res.data),
      fail: reject
    })
  })
}

/**
 * 将 ArrayBuffer 保存到本地用户文件目录
 * @param {ArrayBuffer} arrayBuffer - 要保存的数据
 * @param {string} fileName - 文件名
 * @returns {Promise<string>} 保存后的本地文件路径
 */
export const saveArrayBufferToFile = (arrayBuffer, fileName) => {
  const filePath = `${wx.env.USER_DATA_PATH}/${fileName}`
  return new Promise((resolve, reject) => {
    fs.writeFile({
      filePath: filePath,
      data: arrayBuffer,
      success: () => resolve(filePath),
      fail: reject
    })
  })
}

/**
 * 将文本字符串保存到本地文件
 * @param {string} text - 文本内容
 * @param {string} fileName - 文件名
 * @returns {Promise<string>} 保存后的本地文件路径
 */
export const saveTextToFile = (text, fileName) => {
  const filePath = `${wx.env.USER_DATA_PATH}/${fileName}`
  return new Promise((resolve, reject) => {
    fs.writeFile({
      filePath: filePath,
      data: text,
      encoding: 'utf8',
      success: () => resolve(filePath),
      fail: reject
    })
  })
}

/**
 * 打开文档（预览PDF/Excel/Word等）
 * @param {string} filePath - 文件路径
 * @returns {Promise<void>}
 */
export const openDocument = (filePath) => {
  return new Promise((resolve, reject) => {
    wx.openDocument({
      filePath: filePath,
      showMenu: true, // 显示右上角菜单（可转发等）
      success: () => resolve(),
      fail: (err) => {
        console.error('打开文档失败:', err)
        // 如果不支持直接打开，尝试用其他方式
        wx.showModal({
          title: '文件已保存',
          content: `文件已保存到本地：${filePath}`,
          showCancel: false
        })
        reject(err)
      }
    })
  })
}

/**
 * 获取文件信息（大小等）
 * @param {string} filePath - 文件路径
 * @returns {Promise<object>} 文件状态信息
 */
export const getFileInfo = (filePath) => {
  return new Promise((resolve, reject) => {
    fs.stat({
      path: filePath,
      success: (res) => resolve(res.stats),
      fail: reject
    })
  })
}

/**
 * 复制文件到指定路径
 * @param {string} srcPath - 源文件路径
 * @param {string} destPath - 目标文件路径
 * @returns {Promise<void>}
 */
export const copyFile = (srcPath, destPath) => {
  return new Promise((resolve, reject) => {
    fs.copyFile({
      srcPath: srcPath,
      destPath: destPath,
      success: () => resolve(),
      fail: reject
    })
  })
}

/**
 * 保存图片到相册
 * @param {string} filePath - 图片文件路径
 * @returns {Promise<void>}
 */
export const saveImageToAlbum = (filePath) => {
  return new Promise((resolve, reject) => {
    wx.saveImageToPhotosAlbum({
      filePath: filePath,
      success: () => {
        wx.showToast({ title: '已保存到相册', icon: 'success' })
        resolve()
      },
      fail: (err) => {
        // 如果是权限问题，引导用户授权
        if (err.errMsg && err.errMsg.includes('auth')) {
          wx.showModal({
            title: '需要相册权限',
            content: '请在设置中允许小程序保存图片到相册',
            confirmText: '去设置',
            success: (res) => {
              if (res.confirm) {
                wx.openSetting()
              }
            }
          })
        } else {
          wx.showToast({ title: '保存失败', icon: 'none' })
        }
        reject(err)
      }
    })
  })
}
