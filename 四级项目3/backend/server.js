// 作者：王如恩 24002120528 | 建立时间：2026-12-02 | 大模型：GLM-5.3-Flash | 功能：LLM 中间层入口，托管 frontend 静态资源 + 转发 /api/ai/* 到大模型，端口 8325
// 统一响应格式 { code, msg, data }；API Key 仅保存在 backend/.env，前端永不接触
require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const path = require('path');

// ===== 引入 AI 路由（chat 等） =====
const wre_aiRoutes = require('./routes/ai');

const wre_app = express();
const wre_port = process.env.PORT || 8325;

// ===== 中间件 =====
wre_app.use(cors());                                   // 放开全部跨域
wre_app.use(express.json({ limit: '1mb' }));           // 解析 JSON 请求体
wre_app.use(express.urlencoded({ extended: true }));

// 简单请求日志（路径、耗时、状态码），便于调试
wre_app.use(function wre_logger(req, res, next) {
  const wre_start = Date.now();
  res.on('finish', function () {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url} -> ${res.statusCode} (${Date.now() - wre_start}ms)`);
  });
  next();
});

// ===== 静态资源托管：frontend 目录 =====
const wre_frontendDir = path.join(__dirname, '..', 'frontend');
wre_app.use(express.static(wre_frontendDir));
// 根路径欢迎页提示
wre_app.get('/', function (req, res) {
  res.sendFile(path.join(wre_frontendDir, 'index.html'));
});

// ===== 挂载 AI 路由：/api/ai/* =====
wre_app.use('/api/ai', wre_aiRoutes);

// ===== 健康检查 =====
wre_app.get('/api/health', function (req, res) {
  res.json({ code: 0, msg: 'ok', data: { service: 'pdd-smart-shopping', llm: process.env.LLM_MODEL } });
});

// ===== 404 兜底 =====
wre_app.use(function wre_404(req, res) {
  res.json({ code: 404, msg: '接口不存在：' + req.method + ' ' + req.url, data: null });
});

// ===== 错误兜底 =====
wre_app.use(function wre_errHandler(err, req, res, next) {
  console.error('[SERVER ERROR]', err);
  res.json({ code: 5000, msg: '服务器内部错误：' + err.message, data: null });
});

// ===== 启动 =====
wre_app.listen(wre_port, function () {
  console.log('==========================================');
  console.log(' 王如恩 24002120528 · LLM 应用设计实验');
  console.log(' 智能电商导购 后端中间层已启动');
  console.log(' 前端页面：http://localhost:' + wre_port + '/');
  console.log(' AI 接口示例：POST /api/ai/chat');
  console.log(' 大模型：' + (process.env.LLM_MODEL || '未配置'));
  console.log('==========================================');
});
