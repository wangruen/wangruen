// 作者：王如恩 24002120528 | 建立时间：2026-12-02 | 大模型：GLM-5.3-Flash | 功能：前端入口，渲染图片红框中的分类导航（10 个圆形图标 2 行 5 列）+ 调用后端 /api/ai/chat 实现智能导购对话；所有请求与响应 console.log 留证

// ===== 分类数据：图片红框中的 10 项（2 行 5 列） =====
var wre_catList = [
  { label: "水果及制品", icon: "🫐", emoji: "🥝" },
  { label: "柑橘橙柚",   icon: "🍊", emoji: "" },
  { label: "瓜果桃梨",   icon: "🍐", emoji: "" },
  { label: "冰淇淋/蛋糕", icon: "🍦", emoji: "" },
  { label: "热带水果",   icon: "🍌", emoji: "" },
  { label: "蔬菜及制品", icon: "🥦", emoji: "" },
  { label: "熟食半成品", icon: "🥘", emoji: "" },
  { label: "品质肉禽",   icon: "🍗", emoji: "" },
  { label: "海鲜水产",   icon: "🦐", emoji: "" },
  { label: "蛋及蛋制品", icon: "🥚", emoji: "" }
];

// ===== 后端接口地址（前后端同端口可直接用 /api/ 相对路径） =====
var wre_apiBase = ''; // 后端 server.js 托管 frontend，所以前端直接用 /api/ai/chat

// ===== 多轮对话上下文（仅当前页面会话，不写数据库） =====
var wre_messages = [];
var wre_sending = false;

// 功能：渲染分类导航网格（10 个圆形图标），点击任意分类标签自动作为问题发给 AI
function wre_renderCats() {
  var wre_box = document.getElementById('wre_catGrid');
  wre_catList.forEach(function (wre_cat) {
    var wre_div = document.createElement('div');
    wre_div.className = 'wre_catItem';
    wre_div.innerHTML =
      '<div class="wre_catIcon" data-name="' + wre_cat.label + '">' + wre_cat.icon + '</div>' +
      '<div class="wre_catLabel">' + wre_cat.label + '</div>';
    // 点击分类图标 → 让 AI 推荐该分类下的好货
    wre_div.querySelector('.wre_catIcon').addEventListener('click', function () {
      wre_sendByText('给我推荐「' + wre_cat.label + '」里值得买的商品，说 3 个理由。');
    });
    wre_box.appendChild(wre_div);
  });
}

// 功能：渲染一条消息气泡，role = user / ai / err
function wre_addMsg(wre_role, wre_text) {
  var wre_box = document.getElementById('wre_chatBox');
  var wre_div = document.createElement('div');
  wre_div.className = 'wre_msg wre_msg_' + wre_role;
  wre_div.appendChild(document.createTextNode(wre_text));
  wre_box.appendChild(wre_div);
  wre_box.scrollTop = wre_box.scrollHeight;
  return wre_div;
}

// 功能：统一调用后端 /api/ai/chat；失败时在聊天区给错误气泡（不白屏）；请求与响应均 console.log 留证
function wre_callChat(wre_userMsg) {
  wre_sending = true;
  var wre_sendBtn = document.getElementById('wre_sendBtn');
  wre_sendBtn.disabled = true;
  var wre_think = wre_addMsg('ai', '正在思考');

  // 前端只传一句话（userMessage 字段），后端统一注入 system prompt
  var wre_body = { userMessage: wre_userMsg };
  console.log('[前端发送请求] /api/ai/chat body =', wre_body);

  fetch(wre_apiBase + '/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(wre_body)
  })
    .then(function (wre_res) {
      return wre_res.json();
    })
    .then(function (wre_data) {
      console.log('[后端返回完整 JSON]', wre_data);
      // 统一响应格式 { code, msg, data }：code=0 成功
      wre_think.remove();
      if (wre_data.code === 0) {
        wre_addMsg('ai', wre_data.data);
        console.log('[模型回复]', wre_data.data);
      } else {
        wre_addMsg('err', '后端返回错误：' + wre_data.msg + '（code=' + wre_data.code + '）');
      }
    })
    .catch(function (wre_err) {
      console.log('[请求失败]', wre_err);
      wre_think.remove();
      wre_addMsg('err', '网络请求失败：' + wre_err.message + '\n（请确认后端已在 http://localhost:8325 启动）');
    })
    .finally(function () {
      wre_sending = false;
      wre_sendBtn.disabled = false;
      document.getElementById('wre_input').focus();
    });
}

// 功能：发送入口——判空、防重复、调用后端
function wre_sendByText(wre_text) {
  if (wre_sending) return;
  var wre_text = String(wre_text || '').trim();
  if (!wre_text) return;
  wre_addMsg('user', wre_text);
  wre_callChat(wre_text);
}

// 功能：初始化——渲染分类、绑定发送按钮和键盘事件（Enter 发送 / Shift+Enter 换行）、绑定快捷提问按钮、渲染欢迎语
function wre_init() {
  wre_renderCats();

  document.getElementById('wre_sendBtn').addEventListener('click', function () {
    var wre_input = document.getElementById('wre_input');
    var wre_text = wre_input.value.trim();
    wre_input.value = '';
    wre_sendByText(wre_text);
  });

  document.getElementById('wre_input').addEventListener('keydown', function (wre_e) {
    if (wre_e.key === 'Enter' && !wre_e.shiftKey) {
      wre_e.preventDefault();
      var wre_input = document.getElementById('wre_input');
      var wre_text = wre_input.value.trim();
      wre_input.value = '';
      wre_sendByText(wre_text);
    }
  });

  // 快捷提问按钮
  document.querySelectorAll('.wre_qBtn').forEach(function (wre_btn) {
    wre_btn.addEventListener('click', function () {
      wre_sendByText(wre_btn.getAttribute('data-q'));
    });
  });

  // AI 欢迎语
  wre_addMsg('ai', '你好～我是小拼 🎉\n点击上方商品分类，或直接告诉我你的需求，我帮你推荐好货！');
}

// 功能：页面加载完成后初始化
window.addEventListener('DOMContentLoaded', wre_init);
