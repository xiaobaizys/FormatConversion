/**
 * utils/excelHelper.js
 * Excel 处理工具封装
 * 基于 xlsx 库（SheetJS），支持 .xlsx / .xls 解析
 *
 * 【使用前准备】
 * 用户需将 xlsx.min.js 放入 miniprogram/libs/ 目录
 * 安装方式：npm install xlsx
 * 复制路径：node_modules/xlsx/dist/xlsx.min.js -> miniprogram/libs/xlsx.min.js
 */

import { readFileAsArrayBuffer } from './fileHelper'

/**
 * 解析 Excel 文件，返回 JSON 数据
 * @param {string} filePath - Excel 文件临时路径
 * @param {number|string} sheetIndexOrName - 工作表索引（从0开始）或名称，默认0
 * @param {boolean} headerRow - 是否将第一行作为表头，默认true
 * @returns {Promise<{sheetName: string, data: Array<object>, headers: Array<string>}>}
 */
export const excelToJSON = async (filePath, sheetIndexOrName = 0, headerRow = true) => {
  // 加载 xlsx 库
  let XLSX
  try {
    XLSX = require('../libs/xlsx.min.js')
  } catch (err) {
    throw new Error('xlsx 库加载失败，请确认已将 xlsx.min.js 放入 miniprogram/libs/ 目录')
  }

  // 读取文件为 ArrayBuffer
  const arrayBuffer = await readFileAsArrayBuffer(filePath)
  if (!arrayBuffer || arrayBuffer.byteLength === 0) {
    throw new Error('文件为空，无法解析')
  }

  // 解析工作簿
  let workbook
  try {
    workbook = XLSX.read(new Uint8Array(arrayBuffer), { type: 'array' })
  } catch (err) {
    throw new Error('文件格式不支持或文件已损坏')
  }

  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error('文件中没有找到工作表')
  }

  // 确定目标工作表
  let sheetName
  if (typeof sheetIndexOrName === 'string') {
    // 按名称查找
    if (workbook.SheetNames.includes(sheetIndexOrName)) {
      sheetName = sheetIndexOrName
    } else {
      throw new Error(`未找到名为 "${sheetIndexOrName}" 的工作表`)
    }
  } else {
    // 按索引查找
    if (sheetIndexOrName >= workbook.SheetNames.length) {
      throw new Error(`工作表索引 ${sheetIndexOrName} 超出范围（共 ${workbook.SheetNames.length} 个）`)
    }
    sheetName = workbook.SheetNames[sheetIndexOrName]
  }

  const worksheet = workbook.Sheets[sheetName]

  // 转换为 JSON
  const jsonData = XLSX.utils.sheet_to_json(worksheet, {
    header: headerRow ? undefined : 1,  // header:1 表示不将第一行作为表头
    defval: '',                         // 空单元格默认值
    blankrows: false                    // 跳过空行
  })

  // 提取表头
  let headers = []
  if (jsonData.length > 0) {
    headers = Object.keys(jsonData[0])
  }

  return {
    sheetName: sheetName,
    data: jsonData,
    headers: headers,
    rowCount: jsonData.length
  }
}

/**
 * 获取 Excel 文件所有工作表名称
 * @param {string} filePath - Excel 文件临时路径
 * @returns {Promise<Array<string>>} 工作表名称数组
 */
export const getSheetNames = async (filePath) => {
  let XLSX
  try {
    XLSX = require('../libs/xlsx.min.js')
  } catch (err) {
    throw new Error('xlsx 库加载失败，请确认已将 xlsx.min.js 放入 miniprogram/libs/ 目录')
  }

  const arrayBuffer = await readFileAsArrayBuffer(filePath)
  if (!arrayBuffer || arrayBuffer.byteLength === 0) {
    throw new Error('文件为空')
  }

  const workbook = XLSX.read(new Uint8Array(arrayBuffer), { type: 'array' })
  return workbook.SheetNames
}

/**
 * 将 JSON 数据导出为 Excel 文件
 * @param {Array<object>} jsonData - JSON 数据数组
 * @param {string} sheetName - 工作表名称，默认 'Sheet1'
 * @returns {Uint8Array} Excel 文件二进制数据
 */
export const jsonToExcel = (jsonData, sheetName = 'Sheet1') => {
  if (!jsonData || jsonData.length === 0) {
    throw new Error('没有数据可导出')
  }

  let XLSX
  try {
    XLSX = require('../libs/xlsx.min.js')
  } catch (err) {
    throw new Error('xlsx 库加载失败')
  }

  const worksheet = XLSX.utils.json_to_sheet(jsonData)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName)
  const excelBuffer = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' })
  return new Uint8Array(excelBuffer)
}
