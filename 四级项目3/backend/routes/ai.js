// 作者：王如恩 24002120528 | 建立时间：2026-12-02 | 大模型：GLM-5.3-Flash | 功能：/api/ai/chat 路由，读取 .env 密钥并转发到硅基流动 chat/completions；API Key 仅保存在服务端
const router = require('express').Router();

// 功能：统一的 LLM 代理调用，读取 .env 配置，组装 messages，转发到硅基流动接口；失败时返回 code!=0 的错误对象
async function wre_callLLM(wre_messages) {
  const wre_url = (process.env.LLM_BASE_URL || 'https://api.siliconflow.cn/v1') + '/chat/completions';
  const wre_body = {
    model: process.env.LLM_MODEL || 'deepseek-ai/DeepSeek-V4-Flash',
    messages: wre_messages,
    stream: false,
    temperature: 0.7,
    max_tokens: 800
  };
  const wre_resp = await fetch(wre_url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + process.env.LLM_API_KEY
    },
    body: JSON.stringify(wre_body),
    signal: AbortSignal.timeout(45000) // 45 秒超时，留够模型响应时间
  });
  if (!wre_resp.ok) {
    const wre_txt = await wre_resp.text();
    throw new Error('上游返回 ' + wre_resp.status + ': ' + wre_txt.slice(0, 200));
  }
  return wre_resp.json();
}

// ===== POST /api/ai/chat =====
// 请求体 { messages: [ { role, content }, ... ] }
// 支持：(a) 完整 messages 数组  (b) 仅 userMessage 字段，后端注入电商导购 system prompt
// 统一响应 { code: 0/非0, msg, data }
router.post('/chat', async function (req, res) {
  try {
    let wre_messages = req.body && req.body.messages;

    // 如果前端只传 userMessage，由后端统一注入 system prompt（避免每次前端写重复设定）
    if (!Array.isArray(wre_messages) && typeof (req.body && req.body.userMessage) === 'string') {
      const wre_user = String(req.body.userMessage).trim();
      if (!wre_user) { return res.json({ code: 4001, msg: 'userMessage 不能为空', data: null }); }
      // 统一 system prompt：把 LLM 定位为拼多多风格的智能导购助手
      wre_messages = [
        { role: 'system', content: '你是拼多多风格电商平台的智能导购助手，名叫\"小拼\"。你擅长根据用户的购物需求推荐合适的商品分类。平台有以下一级分类：水果及制品、柑橘橙柚、瓜果桃梨、冰淇淋/蛋糕、热带水果、蔬菜及制品、熟食半成品、品质肉禽、海鲜水产、蛋及蛋制品、休闲零食、粮油调味、家居百货、美妆护肤、数码电器、母婴玩具、运动户外、服饰鞋包。每次回答：1) 推荐 2-4 个最匹配的分类；2) 对每个分类给 1 句简洁理由；3) 语气亲切活泼不超过 200 字。' },
        { role: 'user', content: wre_user }
      ];
    }

    if (!Array.isArray(wre_messages) || wre_messages.length === 0) {
      return res.json({ code: 4002, msg: 'messages 数组为空', data: null });
    }

    console.log('请求体：', JSON.stringify(wre_messages, null, 2).slice(0, 600));
    const wre_data = await wre_callLLM(wre_messages);
    const wre_reply = wre_data.choices[0].message.content;
    console.log('模型返回：', wre_reply.slice(0, 400));

    res.json({ code: 0, msg: 'ok', data: wre_reply });
  } catch (wre_err) {
    console.error('[LLM 调用失败]', wre_err.message);
    res.json({ code: 5001, msg: '大模型调用失败：' + wre_err.message, data: null });
  }
});

module.exports = router;
