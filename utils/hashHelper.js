/**
 * utils/hashHelper.js
 * 文件哈希校验工具封装
 * 基于 spark-md5 库，支持大文件分块计算 MD5
 *
 * 【使用前准备】
 * 用户需将 spark-md5.min.js 放入 miniprogram/libs/ 目录
 * 安装方式：npm install spark-md5
 * 复制路径：node_modules/spark-md5/spark-md5.min.js -> miniprogram/libs/spark-md5.min.js
 */

import { readFileAsArrayBuffer } from './fileHelper'

const fs = wx.getFileSystemManager()

/**
 * 计算小文件 MD5（一次性读取，适用于 < 10MB 文件）
 * @param {string} filePath - 文件临时路径
 * @returns {Promise<string>} MD5 哈希值（小写十六进制）
 */
export const getFileMD5 = async (filePath) => {
  let SparkMD5
  try {
    SparkMD5 = require('../libs/spark-md5.min.js')
  } catch (err) {
    throw new Error('spark-md5 库加载失败，请确认已将 spark-md5.min.js 放入 miniprogram/libs/ 目录')
  }

  const arrayBuffer = await readFileAsArrayBuffer(filePath)
  const spark = new SparkMD5.ArrayBuffer()
  spark.append(arrayBuffer)
  return spark.end()
}

/**
 * 计算大文件 MD5（分块读取，避免内存溢出，适用于任意大小文件）
 * @param {string} filePath - 文件路径
 * @param {object} options - 可选配置
 *   - chunkSize: 每次读取块大小（字节），默认 2MB (2 * 1024 * 1024)
 *   - onProgress: 进度回调 (percent: string, loaded: number, total: number)
 * @returns {Promise<string>} MD5 哈希值（小写十六进制）
 */
export const getFileMD5Large = (filePath, options = {}) => {
  const { chunkSize = 2 * 1024 * 1024, onProgress } = options

  return new Promise((resolve, reject) => {
    // 加载 spark-md5
    let SparkMD5
    try {
      SparkMD5 = require('../libs/spark-md5.min.js')
    } catch (err) {
      reject(new Error('spark-md5 库加载失败，请确认已将 spark-md5.min.js 放入 miniprogram/libs/ 目录'))
      return
    }

    // 获取文件信息
    fs.stat({
      path: filePath,
      success: (stat) => {
        const fileSize = stat.stats ? stat.stats.size : 0
        if (fileSize === 0) {
          reject(new Error('文件为空'))
          return
        }

        let offset = 0
        const spark = new SparkMD5.ArrayBuffer()

        /**
         * 递归分块读取文件
         */
        const readChunk = () => {
          const end = Math.min(offset + chunkSize, fileSize)
          const length = end - offset

          fs.readFile({
            filePath: filePath,
            position: offset,
            length: length,
            success: (res) => {
              // 追加数据到 MD5 计算器
              spark.append(res.data)
              offset = end

              // 计算进度
              const percent = ((offset / fileSize) * 100).toFixed(2)
              onProgress && onProgress(percent, offset, fileSize)

              // 判断是否读取完毕
              if (offset < fileSize) {
                // 继续读取下一块
                readChunk()
              } else {
                // 完成，返回最终 MD5 值
                const md5 = spark.end()
                resolve(md5)
              }
            },
            fail: (err) => {
              reject(new Error(`读取文件失败（位置 ${offset}）：${err.errMsg}`))
            }
          })
        }

        // 开始读取
        readChunk()
      },
      fail: (err) => {
        reject(new Error(`获取文件信息失败：${err.errMsg}`))
      }
    })
  })
}

/**
 * 智能计算 MD5：小文件（< 10MB）一次性读取，大文件分块读取
 * @param {string} filePath - 文件路径
 * @param {function} onProgress - 进度回调
 * @returns {Promise<string>} MD5 哈希值
 */
export const getFileMD5Auto = async (filePath, onProgress) => {
  const THRESHOLD = 10 * 1024 * 1024 // 10MB

  return new Promise((resolve, reject) => {
    fs.stat({
      path: filePath,
      success: async (stat) => {
        const fileSize = stat.stats ? stat.stats.size : 0
        try {
          if (fileSize <= THRESHOLD) {
            const md5 = await getFileMD5(filePath)
            onProgress && onProgress('100.00', fileSize, fileSize)
            resolve(md5)
          } else {
            const md5 = await getFileMD5Large(filePath, { onProgress })
            resolve(md5)
          }
        } catch (err) {
          reject(err)
        }
      },
      fail: () => {
        // 无法获取文件大小时，回退到一次性读取
        getFileMD5(filePath).then(resolve).catch(reject)
      }
    })
  })
}

/**
 * 将 MD5 字符串中的字母转为大写
 * @param {string} md5 - 小写 MD5 字符串
 * @returns {string} 大写 MD5
 */
export const md5ToUpper = (md5) => {
  return md5.toUpperCase()
}
