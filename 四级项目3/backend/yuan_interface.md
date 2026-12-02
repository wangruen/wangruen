# =========================================================
# yuan_interface.md · 四级项目3 · LLM 应用设计实验
# 统一响应格式：{ code, msg, data }
# code = 0 表示成功；非 0 表示失败
# 所有接口以 /api/ 为前缀，全部 JSON 格式
# =========================================================

---

## 1. POST /api/ai/chat

**功能**：调用大模型聊天接口，后端统一转发，屏蔽 API Key。

### 请求方式
`POST`
`Content-Type: application/json`

### 请求参数（两种二选一）

**方式 A（推荐）**：前端只传用户一句话，由后端注入统一 system prompt
```json
{
  "userMessage": "我想给妈妈买点补气血的，有什么推荐？"
}
```

**方式 B**：前端完整传入多轮 messages 数组，用于需要自定义 system prompt 或保留完整多轮上下文
```json
{
  "messages": [
    { "role": "system", "content": "你是拼多多风格的智能导购。" },
    { "role": "user", "content": "我想给妈妈买点补气血的，有什么推荐？" }
  ]
}
```

### 成功响应示例
```json
{
  "code": 0,
  "msg": "ok",
  "data": "推荐「品质肉禽」和「蛋及蛋制品」：1) 品质肉禽：牛肉、乌鸡富含铁元素，是补气血首选；2) 蛋及蛋制品：鸡蛋鹌鹑蛋蛋白质丰富，适合日常搭配。另外「熟食半成品」里的红枣桂圆八宝粥也值得一看哦～"
}
```

### 错误响应示例
```json
{ "code": 4001, "msg": "userMessage 不能为空", "data": null }
{ "code": 4002, "msg": "messages 数组为空",      "data": null }
{ "code": 5001, "msg": "大模型调用失败：上游返回 401...", "data": null }
```

---

## 2. GET /api/health

**功能**：健康检查，返回当前服务与大模型型号。

### 成功响应示例
```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "service": "pdd-smart-shopping",
    "llm": "deepseek-ai/DeepSeek-V4-Flash"
  }
}
```

---

## 3. 接口清单汇总（本次实验共 2 个接口）

| 方法 | 路径           | 功能     | 成功 code | 备注               |
|------|----------------|----------|-----------|--------------------|
| POST | /api/ai/chat   | AI 对话  | 0         | 后端转发到大模型   |
| GET  | /api/health    | 健康检查 | 0         | 无大模型调用       |
