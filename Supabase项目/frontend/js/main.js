/* ============ 拼多多商城数据台 · 原生 JavaScript ============ */
/* 数据来源：Supabase PostgREST 接口，匿名可读（RLS 策略），无任何第三方库 */

// ---------- Supabase 配置 ----------
var SUPABASE_URL = 'https://oeuwbxfmymesjnhiwrcl.supabase.co';
var API_KEY = 'sb_publishable_K0xH-hEvbyk7W7E5-sJ8VA_yZ3yfoOu';

// 统一的请求头：apikey + Authorization，匿名身份只能读
var HEADERS = {
  'apikey': API_KEY,
  'Authorization': 'Bearer ' + API_KEY
};

/**
 * 调用 Supabase REST 接口
 * @param {string} table  表名（products / members / orders）
 * @param {string} query  PostgREST 查询参数，如 '?select=*&order=sales.desc'
 * @returns {Promise<Array>} 数据数组
 */
function fetchTable(table, query) {
  var url = SUPABASE_URL + '/rest/v1/' + table + query;
  return fetch(url, { headers: HEADERS })
    .then(function (res) {
      if (!res.ok) {
        throw new Error('接口返回错误：HTTP ' + res.status);
      }
      return res.json();
    });
}

// ---------- 工具函数 ----------

// 时间格式化：2026-11-27 10:23
function formatTime(t) {
  if (!t) return '-';
  var d = new Date(t);
  var p = function (n) { return n < 10 ? '0' + n : '' + n; };
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) +
    ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}

// 会员等级样式分类：普通0 黄金1 钻石2 黑卡3
function levelClass(level) {
  if (level === '黑卡会员') return 'level-3';
  if (level === '钻石会员') return 'level-2';
  if (level === '黄金会员') return 'level-1';
  return 'level-0';
}

// 商品分类对应的展示字符（纯文本装饰，不用任何图标库）
function categoryMark(category) {
  var map = {
    '生鲜水果': '果', '服饰内衣': '衣', '数码电器': '电', '日用百货': '日',
    '鞋靴箱包': '鞋', '母婴玩具': '玩', '食品饮料': '食', '数码配件': '配'
  };
  return map[category] || '拼';
}

// ---------- 商品渲染 ----------
function loadProducts() {
  var grid = document.getElementById('product-grid');
  fetchTable('products', '?select=*&order=sales.desc&limit=8')
    .then(function (list) {
      grid.innerHTML = list.map(function (p) {
        return '<div class="product-card">' +
          '<div class="product-thumb">' + categoryMark(p.category) + '</div>' +
          '<div class="product-info">' +
            '<div class="product-name">' + p.name + '</div>' +
            '<div class="product-tags">' +
              '<span class="tag">' + p.category + '</span>' +
              '<span class="tag shop">' + (p.shop_name || '拼多多好店') + '</span>' +
            '</div>' +
            '<div class="product-price">' +
              '<span class="price-now"><small>¥</small>' + p.price + '</span>' +
              '<span class="price-old">¥' + (p.original_price || p.price) + '</span>' +
            '</div>' +
            '<div class="product-sales">已拼 ' + p.sales + ' 件 · 库存 ' + p.stock + '</div>' +
          '</div>' +
        '</div>';
      }).join('');
    })
    .catch(function (err) {
      grid.innerHTML = '<p class="tip">商品加载失败：' + err.message + '</p>';
    });
}

// ---------- 会员渲染 ----------
function loadMembers() {
  var tbody = document.querySelector('#member-table tbody');
  fetchTable('members', '?select=*&order=points.desc&limit=8')
    .then(function (list) {
      tbody.innerHTML = list.map(function (m) {
        return '<tr>' +
          '<td>' + m.id + '</td>' +
          '<td>' + m.nickname + '</td>' +
          '<td>' + (m.phone || '-') + '</td>' +
          '<td>' + (m.city || '-') + '</td>' +
          '<td><span class="level-badge ' + levelClass(m.level) + '">' + m.level + '</span></td>' +
          '<td>' + m.points + '</td>' +
          '<td>' + formatTime(m.created_at) + '</td>' +
        '</tr>';
      }).join('');
    })
    .catch(function (err) {
      tbody.innerHTML = '<tr><td colspan="7" class="tip">会员加载失败：' + err.message + '</td></tr>';
    });
}

// ---------- 订单渲染 ----------
function loadOrders() {
  var tbody = document.querySelector('#order-table tbody');
  fetchTable('orders', '?select=*&order=created_at.desc&limit=8')
    .then(function (list) {
      tbody.innerHTML = list.map(function (o) {
        return '<tr>' +
          '<td>' + o.order_no + '</td>' +
          '<td>' + o.member_id + '</td>' +
          '<td>' + o.product_id + '</td>' +
          '<td>' + o.quantity + '</td>' +
          '<td>¥' + o.amount + '</td>' +
          '<td><span class="status-badge status-' + o.status + '">' + o.status + '</span></td>' +
          '<td>' + formatTime(o.created_at) + '</td>' +
        '</tr>';
      }).join('');
    })
    .catch(function (err) {
      tbody.innerHTML = '<tr><td colspan="7" class="tip">订单加载失败：' + err.message + '</td></tr>';
    });
}

// ---------- 选项卡切换（首次切换时懒加载对应数据） ----------
var loadedTabs = { products: false, members: false, orders: false };

function bindTabs() {
  var buttons = document.querySelectorAll('.tab-btn');
  for (var i = 0; i < buttons.length; i++) {
    buttons[i].addEventListener('click', function () {
      // 高亮当前按钮
      for (var j = 0; j < buttons.length; j++) {
        buttons[j].classList.remove('active');
      }
      this.classList.add('active');

      // 切换面板
      var tab = this.getAttribute('data-tab');
      var panels = document.querySelectorAll('.tab-panel');
      for (var k = 0; k < panels.length; k++) {
        panels[k].classList.toggle('active', panels[k].id === tab);
      }

      // 懒加载
      if (!loadedTabs[tab]) {
        loadedTabs[tab] = true;
        if (tab === 'members') loadMembers();
        if (tab === 'orders') loadOrders();
      }
    });
  }
}

// ---------- 页面初始化 ----------
(function init() {
  bindTabs();
  loadedTabs.products = true;
  loadProducts();   // 首屏默认加载商品
})();
