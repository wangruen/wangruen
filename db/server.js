// server.js — 诗词数据服务器（作者：王如恩 | 建立时间：2026-11-13 | 使用大模型：GLM-5.3-Flash | 功能名称：本地数据服务器，提供 db.json 中 poems 数据接口并托管仓库静态文件，端口 3004）
// 启动方式：在本文件所在目录执行  node server.js
const http = require('http');
const fs = require('fs');
const path = require('path');

// 服务端口与仓库根目录（db 文件夹的上一级）
const wre_PORT = 3004;
const wre_ROOT = path.join(__dirname, '..');

// 常见文件扩展名对应的响应类型
const wre_MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon'
};

// 功能：读取同目录下的 db.json 并解析成对象返回给回调
function wre_readDb(wre_callback) {
  fs.readFile(path.join(__dirname, 'db.json'), 'utf-8', function (wre_err, wre_text) {
    if (wre_err) { wre_callback(wre_err); return; }
    try { wre_callback(null, JSON.parse(wre_text)); }
    catch (wre_e) { wre_callback(wre_e); }
  });
}

// 功能：返回 JSON 数据响应（统一状态码、UTF-8 编码，并禁止浏览器缓存，保证 db.json 改动刷新即生效）
function wre_sendJson(wre_res, wre_status, wre_obj) {
  wre_res.writeHead(wre_status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store' // 数据接口不缓存：改了 db.json 后刷新页面立即生效
  });
  wre_res.end(JSON.stringify(wre_obj));
}

// 功能：从 poems 数据中派生作者列表（按首次出现顺序去重，统计每位作者收录的作品数）——任务二新增接口的数据加工
function wre_buildAuthors(wre_poems) {
  var wre_map = {};
  var wre_list = [];
  wre_poems.forEach(function (wre_p) {
    if (!wre_map[wre_p.author]) {
      wre_map[wre_p.author] = { name: wre_p.author, count: 0 };
      wre_list.push(wre_map[wre_p.author]);
    }
    wre_map[wre_p.author].count += 1;
  });
  return wre_list;
}

// 功能：创建服务器——/api/poems、/db.json 返回诗词数据；/api/authors 返回作者列表（任务二新增）；其余路径按静态文件从仓库根目录读取
const wre_server = http.createServer(function (wre_req, wre_res) {
  // 允许跨域：即使 HTML 以 file:// 方式打开，也能从本服务器取到数据
  wre_res.setHeader('Access-Control-Allow-Origin', '*');

  var wre_url = decodeURIComponent(wre_req.url.split('?')[0]);

  // 数据接口：返回 db.json 全部内容（含 poems 数组）
  if (wre_url === '/api/poems' || wre_url === '/db.json') {
    wre_readDb(function (wre_err, wre_data) {
      if (wre_err) { wre_sendJson(wre_res, 500, { error: '读取 db.json 失败：' + wre_err.message }); return; }
      wre_sendJson(wre_res, 200, wre_data);
    });
    return;
  }

  // 数据接口：返回作者列表（由 poems 派生，含每位作者的作品数）——任务二新增
  if (wre_url === '/api/authors') {
    wre_readDb(function (wre_err, wre_data) {
      if (wre_err) { wre_sendJson(wre_res, 500, { error: '读取 db.json 失败：' + wre_err.message }); return; }
      wre_sendJson(wre_res, 200, { authors: wre_buildAuthors(wre_data.poems || []) });
    });
    return;
  }

  // 静态文件：根路径默认返回 index.html，其余按仓库根目录拼路径读取
  var wre_file = wre_url === '/' ? '/index.html' : wre_url;
  var wre_full = path.normalize(path.join(wre_ROOT, wre_file));
  // 防止路径越权访问仓库以外的文件
  if (wre_full.indexOf(wre_ROOT) !== 0) {
    wre_sendJson(wre_res, 403, { error: 'Forbidden' });
    return;
  }
  fs.readFile(wre_full, function (wre_err, wre_buf) {
    if (wre_err) {
      wre_res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      wre_res.end('404 Not Found: ' + wre_file);
      return;
    }
    var wre_ext = path.extname(wre_full).toLowerCase();
    wre_res.writeHead(200, { 'Content-Type': wre_MIME[wre_ext] || 'application/octet-stream' });
    wre_res.end(wre_buf);
  });
});

// 功能：监听 3004 端口并打印启动提示
wre_server.listen(wre_PORT, function () {
  console.log('诗词数据服务器已启动：http://localhost:' + wre_PORT);
  console.log('数据接口示例：  http://localhost:' + wre_PORT + '/api/poems');
});
