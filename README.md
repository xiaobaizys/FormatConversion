# 笑声文档工具箱 😊

一个功能丰富的微信小程序，提供纯本地文件处理工具，所有数据均在设备本地运行，不上传任何信息到服务器。

## ✨ 功能特性

### 📄 PDF处理

- **PDF合并** - 将多个PDF文件合并为一个
- **PDF拆分** - 将PDF按页数拆分成多个文件
- **PDF提取** - 提取PDF中的文本内容

### 📱 二维码工具

- **二维码生成** - 将文本/网址生成为二维码图片
- **二维码扫描** - 扫描识别二维码内容

### 🔄 格式转换

- **图片转PDF** - 将多张图片合并为PDF文档

### 📊 Excel处理

- **Excel转JSON** - 解析Excel文件并转换为JSON格式

### 🗜️ 图片压缩

- 本地图片压缩，支持多种压缩质量设置

### 🔐 文件校验

- 文件MD5哈希值计算，用于文件完整性校验

## 🏗️ 项目结构

```
miniprogram/
├── .gitignore              # Git忽略配置
├── app.js                  # 应用入口
├── app.json                # 应用配置（路由/分包）
├── app.wxss                # 全局样式
├── package.json            # Node.js依赖配置
├── package-lock.json       # 依赖锁定文件
├── project.config.json     # 微信开发者工具项目配置
├── project.private.config.json  # 私有配置
├── sitemap.json            # 站点地图配置
├── pages/
│   └── index/              # 首页导航
│       ├── index.js        # 页面逻辑
│       ├── index.json      # 页面配置
│       ├── index.wxml      # 页面结构
│       └── index.wxss      # 页面样式
├── subpkg/                 # 分包页面（按需加载）
│   ├── pdf/                # PDF处理模块
│   │   ├── merge.js/json/wxml/wxss      # PDF合并
│   │   ├── split.js/json/wxml/wxss      # PDF拆分
│   │   └── extract.js/json/wxml/wxss    # PDF提取
│   ├── qrcode/             # 二维码模块
│   │   ├── generate.js/json/wxml/wxss   # 二维码生成
│   │   └── scan.js/json/wxml/wxss       # 二维码扫描
│   ├── convert/            # 格式转换模块
│   │   └── imageToPdf.js/json/wxml/wxss # 图片转PDF
│   ├── excel/              # Excel处理模块
│   │   └── excelToJson.js/json/wxml/wxss # Excel转JSON
│   ├── compress/           # 图片压缩模块
│   │   └── imageCompress.js/json/wxml/wxss # 图片压缩
│   └── hash/               # 文件校验模块
│       └── fileHash.js/json/wxml/wxss   # MD5计算
├── utils/                  # 工具函数
│   ├── pdfHelper.js        # PDF处理工具
│   ├── qrcodeHelper.js     # 二维码工具
│   ├── convertHelper.js    # 格式转换工具
│   ├── excelHelper.js      # Excel处理工具
│   ├── imageHelper.js      # 图片处理工具
│   ├── hashHelper.js       # 哈希计算工具
│   └── fileHelper.js       # 文件操作工具
└── libs/                   # 第三方库（已打包）
    ├── pdf-lib.min.js      # PDF处理库
    ├── spark-md5.min.js    # MD5计算库
    ├── weapp-qrcode.js     # 二维码生成库
    └── xlsx.min.js         # Excel解析库
```

## 🚀 快速开始

### 环境要求

- **微信开发者工具** - 最新稳定版
- **Node.js** - v14+（用于依赖管理和构建）

### 安装 Node.js（如果未安装）

1. 访问 [Node.js 官方网站](https://nodejs.org/)
2. 下载 LTS 版本（推荐）
3. 安装并确保配置环境变量（安装时勾选 "Add to PATH"）
4. 验证安装：
   ```bash
   node --version  # 显示 Node.js 版本
   npm --version   # 显示 npm 版本
   ```

### 开发步骤

1. **克隆项目到本地**

   ```bash
   git clone <repository-url>
   cd miniprogram
   ```

2. **安装项目依赖**

   ```bash
   # 使用 npm 安装依赖（推荐）
   npm install

   # 或使用 npm ci 安装锁定版本（适合 CI/CD 环境）
   # npm ci
   ```

3. **打开微信开发者工具**
   - 启动微信开发者工具
   - 点击"导入项目"
   - 选择本项目的 `miniprogram` 目录
   - 填写项目名称和 AppID（测试可使用测试号）
   - 点击"确定"导入

4. **预览测试**
   - 项目导入后，等待代码编译完成
   - 点击工具栏的"预览"按钮
   - 扫描生成的二维码在手机微信中预览

5. **真机调试**
   - 点击工具栏的"真机调试"按钮
   - 扫码后在手机上开启调试模式
   - 可在开发者工具中查看真机日志

### 构建发布

1. 在微信开发者工具中点击"上传"
2. 填写版本号和项目备注
3. 上传成功后登录微信公众平台提交审核

## 🔒 隐私保护

本应用所有功能均在用户设备本地运行：

- 📄 PDF处理：文件仅在本机合并/拆分/提取
- 📱 二维码：生成和识别均在本地处理
- 🔄 格式转换：图片转PDF完全本地化
- 📊 Excel解析：文件在本地解析为JSON
- 🗜️ 图片压缩：使用本机Canvas处理
- 🔐 文件校验：MD5计算完全离线

**不会上传任何数据到服务器**，保护您的隐私安全。

## 📦 技术栈

- **框架**: 微信小程序原生框架
- **PDF处理**: pdf-lib v1.17.1
- **Excel解析**: xlsx v0.18.5
- **MD5计算**: spark-md5 v3.0.2
- **二维码**: weapp-qrcode v1.0.0

## 📄 许可证

MIT License

## 📧 联系我们

如有问题或建议，欢迎反馈！

---

😊 让文档处理更简单！

---

😊 让文档处理更简单！
