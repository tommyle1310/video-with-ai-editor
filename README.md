# 🎬 视频AI编辑器

一个基于 Next.js + TailwindCSS + shadcn/ui 的现代化视频编辑界面，支持文件上传、时间线编辑和AI处理。

## ✨ 功能特性

- 📤 **文件上传**: 支持单文件和文件夹上传，拖拽操作
- 📁 **文件管理**: 树形结构文件浏览器，支持预览
- 🎞️ **时间线编辑**: 拖拽排序，可视化编辑
- 👁️ **实时预览**: 支持视频、音频、图片预览
- 🤖 **AI处理**: 一键发送到AI进行智能处理

## 🚀 快速开始

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npm run dev
```

访问 [http://localhost:3000](http://localhost:3000) 查看应用。

## 📁 项目结构

```
src/
├─ app/
│   ├─ layout.tsx          # 应用布局
│   ├─ page.tsx            # 首页
│   ├─ editor/
│   │   └─ page.tsx        # 编辑器页面
│   └─ api/
│       └─ ai/
│           └─ process/
│               └─ route.ts # AI处理API
├─ components/
│   ├─ ui/                 # shadcn/ui 组件
│   ├─ upload-panel.tsx    # 上传面板
│   ├─ file-browser.tsx    # 文件浏览器
│   ├─ timeline-editor.tsx # 时间线编辑器
│   ├─ preview-player.tsx  # 预览播放器
│   └─ ai-process-button.tsx # AI处理按钮
└─ lib/
    ├─ file-utils.ts       # 文件工具函数
    └─ timeline-utils.ts   # 时间线工具函数
```

## 🎯 使用指南

### 1. 上传文件
- 点击"选择文件"上传单个文件
- 点击"选择文件夹"上传整个文件夹
- 支持拖拽文件到上传区域

### 2. 管理文件
- 在文件浏览器中查看上传的文件
- 点击👁️图标预览文件
- 点击➕图标添加到时间线

### 3. 编辑时间线
- 在时间线中拖拽片段调整顺序
- 点击片段进行预览
- 查看片段序号和类型

### 4. AI处理
- 点击"AI处理"按钮发送序列
- 查看处理状态和结果
- 支持处理进度显示

## 🛠️ 技术栈

- **框架**: Next.js 15
- **样式**: TailwindCSS
- **组件**: shadcn/ui
- **图标**: Lucide React
- **语言**: TypeScript

## 📝 API接口

### POST /api/ai/process

发送时间线序列到AI进行处理。

**请求体**:
```json
{
  "sequence": [
    {
      "id": "clip-1",
      "name": "video.mp4",
      "type": "video/mp4",
      "url": "blob:...",
      "order": 1,
      "duration": 30
    }
  ]
}
```

**响应**:
```json
{
  "success": true,
  "message": "成功处理 1 个片段，总时长 0:30",
  "data": {
    "processedFiles": ["clip-1"],
    "totalDuration": 30,
    "outputUrl": "https://example.com/processed-video.mp4"
  }
}
```

## 🎨 界面布局

```
+---------------------------------------------------+
| [UploadPanel] [AI Process Button]                 |
+---------------------------------------------------+
| [FileBrowser: folders & files]                    |
+---------------------------------------------------+
| [TimelineEditor: sequence blocks draggable]       |
+---------------------------------------------------+
| [PreviewPlayer: video/audio/text preview]         |
+---------------------------------------------------+
```

## 🔧 开发说明

- 所有组件都使用 TypeScript 编写
- 支持响应式设计
- 使用 shadcn/ui 组件库
- 遵循现代 React 最佳实践

## 📄 许可证

MIT License