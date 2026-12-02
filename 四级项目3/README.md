# 四级项目3 · LLM 应用设计实验

**智能电商导购（拼多多风格）** · 王如恩 24002120528

## 一、项目概述

本项目是《高级网页设计 I》LLM 应用设计实验的自选题目：**前后端分离架构 + Node.js + Express 中间层 + 硅基流动 SiliconFlow API**，实现一个拼多多风格的电商智能导购应用。

- 前端：还原实验图片中**红色方框标注**的 10 项商品分类导航（2 行 5 列圆形图标），并集成 LLM 导购聊天
- 后端：Express 中间层屏蔽 API Key（仅保存在 `backend/.env`），转发 `/api/ai/chat` 请求到 LLM 服务并统一格式返回
- 大模型：`deepseek-ai/DeepSeek-V4-Flash`（硅基流动），system prompt 将模型定位为拼多多导购 "小拼"
- 端口：**8325**（实验指导书固定端口）

## 二、目录结构

```
四级项目3/
├── frontend/              # 前端（纯原生 HTML/CSS/JS，无任何框架 CDN）
│   ├── index.html         # 首页：分类导航 + AI 导购区
│   ├── css/wre_main.css
│   └── js/wre_app.js
└── backend/               # 后端中间层（Node.js + Express）
    ├── server.js          # 入口：托管 frontend + 挂载 /api/ai/*
    ├── routes/ai.js       # /api/ai/chat 路由
    ├── .env               # ⚠️ API Key，禁止提交到 GitHub
    ├── .gitignore
    ├── package.json
    ├── yuan_interface.md  # 接口清单文档（按指导书要求）
    └── yuan_database.md   # 数据库说明（本实验不涉及持久化）
```

## 三、启动步骤

### 0. 环境要求
- Node.js 24+（本实验用 Node v24.21.0）
- 已在硅基流动申请 API Key 并写入 `backend/.env`（变量名：`LLM_API_KEY`、`LLM_BASE_URL`、`LLM_MODEL`）

### 1. 安装依赖（首次运行）
```powershell
cd 四级项目3\backend
npm.cmd install --no-audit --no-fund
```

### 2. 启动后端 + 前端（由同一个 Express 进程托管）
```powershell
# 从 backend 目录启动（dotenv 会正确读取 backend/.env）
cd 四级项目3\backend
node server.js
```

启动成功后终端会显示：
```
====================================================
 王如恩 24002120528 · LLM 应用设计实验
 智能电商导购 后端中间层已启动
 前端页面：http://localhost:8325/
 AI 接口示例：POST /api/ai/chat
 大模型：deepseek-ai/DeepSeek-V4-Flash
====================================================
请求体： [...]      ← 请求体自动打印（证据留存）
模型返回： ...      ← 模型回复自动打印（证据留存）
```

### 3. 访问
- 前端页面：`http://localhost:8325/`
- 健康检查：`http://localhost:8325/api/health`
- AI 接口（curl 测试）：
  ```powershell
  curl.exe -X POST http://localhost:8325/api/ai/chat `
    -H "Content-Type: application/json" `
    -d "{\"userMessage\":\"减脂食材推荐\"}"
  ```

## 四、核心架构

```
┌────────────────┐   fetch /api/ai/chat    ┌─────────────────────┐
│  浏览器前端     │ ─────────────────────▶  │  Express 中间层      │
│  (原生 HTML)    │  ←───────────────────── │  (屏蔽 API Key)      │
└────────────────┘   JSON {code,msg,data}  │  读取 backend/.env   │
                                             └──────────┬──────────┘
                                                        │ fetch (Bearer API Key)
                                                        ▼
                                             ┌─────────────────────┐
                                             │ 硅基流动 API          │
                                             │ deepseek-ai/...     │
                                             └─────────────────────┘
```

- **前端永不接触 API Key**——只向 Express 发不含密钥的 `/api/ai/chat` 请求
- **统一响应格式**：`{ code, msg, data }`，`code=0` 成功，非 0 失败
- **所有请求与响应数据**：浏览器 console.log + 后端终端 console.log（实验报告证据留存）

## 五、主要接口

| 方法 | 路径           | 功能     | 说明                 |
|------|----------------|----------|----------------------|
| POST | /api/ai/chat   | AI 对话  | 见 backend/yuan_interface.md |
| GET  | /api/health    | 健康检查 | 返回模型名称         |

## 六、截图与证据

- **后端终端输出**（每轮请求的请求体 + 模型返回均自动打印，实验报告截图用）
- **浏览器控制台**（每轮请求的前端发送体 + 后端完整 JSON + 模型回复）
- 前端页面布局：10 项分类导航（图片红框 1:1 还原）+ AI 导购聊天区

## 七、API Key 安全

- 密钥仅存放在 `backend/.env`，已在 `backend/.gitignore` 排除
- 仓库根目录 `.gitignore` 同样排除 `.env`
- 提交到 GitHub 时仓库内**不含任何密钥字段**

## 八、后续可扩展（选做）

- 会话持久化 + MySQL 数据表（见 yuan_database.md）
- 流式输出（SSE）：设置 `Content-Type: text/event-stream` 逐块推送增量
- 模型切换：前端下拉选择不同 LLM，后端按 `LLM_MODEL` 或其他变量转发
- Token 用量统计 + 费用估算
