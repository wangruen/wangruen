// 姓名：王如恩 | 学号：24002120528 | 时间：2026-11-25 | 大模型：GLM
// 知识库问答逻辑：上传解析 → 文件管理 → RAG 问答
// 在浏览器控制台输出发送给大模型的数据与接收自大模型的数据

(function () {
  var wreFileList = document.getElementById('wre_file_list');
  var wreUploadForm = document.getElementById('wre_upload_form');
  var wreFileInput = document.getElementById('wre_file_input');
  var wreUploadBtn = document.getElementById('wre_upload_btn');
  var wreUploadTip = document.getElementById('wre_upload_tip');
  var wreKbChat = document.getElementById('wre_kb_chat');
  var wreKbEmpty = document.getElementById('wre_kb_empty');
  var wreAskForm = document.getElementById('wre_ask_form');
  var wreAskInput = document.getElementById('wre_ask_input');
  var wreAskBtn = document.getElementById('wre_ask_btn');

  // 显示提示信息（wreOk: true 绿 / false 红 / null 灰）
  function wreShowTip(wreMsg, wreOk) {
    wreUploadTip.textContent = wreMsg;
    wreUploadTip.className = 'wre_upload_tip' + (wreOk === true ? ' wre_tip_ok' : wreOk === false ? ' wre_tip_err' : '');
  }

  // 追加一条气泡（wreType: user/ai/err）
  function wreAppendBubble(wreText, wreType, wreTag) {
    if (!wreKbEmpty.hidden) wreKbEmpty.hidden = true;
    var wreDiv = document.createElement('div');
    wreDiv.className = 'wre_kb_msg wre_kb_msg_' + wreType;
    if (wreTag) {
      var wreSpan = document.createElement('span');
      wreSpan.className = 'wre_kb_msg_tag';
      wreSpan.textContent = wreTag;
      wreDiv.appendChild(wreSpan);
      wreDiv.appendChild(document.createTextNode(wreText));
    } else {
      wreDiv.textContent = wreText;
    }
    wreKbChat.appendChild(wreDiv);
    wreKbChat.scrollTop = wreKbChat.scrollHeight;
    return wreDiv;
  }

  // 加载知识库文件列表
  function wreLoadFiles() {
    fetch('http://localhost:8528/api/wre_kb_files')
      .then(function (wreRes) { return wreRes.json(); })
      .then(function (wreData) {
        console.log('知识库文件列表接口返回：', wreData);
        wreFileList.innerHTML = '';
        if (wreData.code !== 0 || wreData.data.total === 0) {
          var wreEmpty = document.createElement('p');
          wreEmpty.className = 'wre_file_empty';
          wreEmpty.textContent = wreData.code === 0 ? '知识库还是空的，先上传一个文件吧' : (wreData.msg || '查询失败');
          wreFileList.appendChild(wreEmpty);
          return;
        }
        wreData.data.list.forEach(function (wreFile) {
          var wreRow = document.createElement('div');
          wreRow.className = 'wre_file_row';

          var wreIcon = document.createElement('span');
          wreIcon.className = 'wre_file_icon';
          wreIcon.textContent = wreFile.wre_type === 'txt' ? '\u{1F4C4}' : '\u{1F4C1}';

          var wreName = document.createElement('span');
          wreName.className = 'wre_file_name';
          wreName.textContent = wreFile.wre_name;

          var wreMeta = document.createElement('span');
          wreMeta.className = 'wre_file_meta';
          wreMeta.textContent = wreFile.wre_type.toUpperCase() + ' · ' + wreFile.wre_chunks + ' 片段';

          var wreDel = document.createElement('button');
          wreDel.className = 'wre_file_del';
          wreDel.type = 'button';
          wreDel.textContent = '删除';
          wreDel.addEventListener('click', function () { wreDeleteFile(wreFile.wre_id); });

          wreRow.appendChild(wreIcon);
          wreRow.appendChild(wreName);
          wreRow.appendChild(wreMeta);
          wreRow.appendChild(wreDel);
          wreFileList.appendChild(wreRow);
        });
      })
      .catch(function (wreErr) {
        console.error('加载文件列表失败：', wreErr);
      });
  }

  // 删除知识库文件
  function wreDeleteFile(wreId) {
    fetch('http://localhost:8528/api/wre_kb_files/' + wreId, { method: 'DELETE' })
      .then(function (wreRes) { return wreRes.json(); })
      .then(function (wreData) {
        console.log('删除接口返回：', wreData);
        wreShowTip(wreData.msg, wreData.code === 0);
        wreLoadFiles();
      })
      .catch(function (wreErr) {
        console.error('删除失败：', wreErr);
        wreShowTip('删除失败，请检查服务是否启动', false);
      });
  }

  // 上传并解析文件
  function wreUpload(wreEvent) {
    wreEvent.preventDefault();
    var wreFile = wreFileInput.files[0];
    if (!wreFile) {
      wreShowTip('请先选择一个文件', false);
      return;
    }
    var wreFormData = new FormData();
    wreFormData.append('wre_file', wreFile);
    wreUploadBtn.disabled = true;
    wreShowTip('正在上传并解析…', null);

    fetch('http://localhost:8528/api/wre_kb_upload', { method: 'POST', body: wreFormData })
      .then(function (wreRes) { return wreRes.json(); })
      .then(function (wreData) {
        console.log('上传接口返回：', wreData);
        if (wreData.code === 0) {
          wreShowTip('解析成功：' + wreData.data.wre_name + '，共切成 ' + wreData.data.wre_chunks + ' 个片段', true);
          wreFileInput.value = '';
          wreLoadFiles();
        } else {
          wreShowTip(wreData.msg || '上传失败', false);
          console.error('上传失败：', wreData.msg);
        }
      })
      .catch(function (wreErr) {
        console.error('上传异常：', wreErr);
        wreShowTip('上传失败，请检查服务是否启动', false);
      })
      .finally(function () {
        wreUploadBtn.disabled = false;
      });
  }

  // 知识库问答
  function wreAsk(wreEvent) {
    wreEvent.preventDefault();
    var wreQuestion = wreAskInput.value.trim();
    if (!wreQuestion) return;

    wreAppendBubble(wreQuestion, 'user');
    wreAskInput.value = '';
    wreAskBtn.disabled = true;
    var wreThinking = wreAppendBubble('正在检索知识库并思考…', 'ai');

    fetch('http://localhost:8528/api/wre_kb_ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ wre_question: wreQuestion })
    })
      .then(function (wreRes) { return wreRes.json(); })
      .then(function (wreData) {
        console.log('知识库问答接口返回：', wreData);
        wreThinking.remove();
        if (wreData.code === 0) {
          var wreTag = '命中 ' + wreData.data.wre_hit_chunks + ' 个片段'
            + (wreData.data.wre_sources.length ? '｜来源：' + Array.from(new Set(wreData.data.wre_sources)).join('、') : '');
          wreAppendBubble(wreData.data.wre_reply, 'ai', wreTag);
        } else {
          wreAppendBubble(wreData.msg || '问答失败', 'err');
          console.error('知识库问答失败：', wreData.msg);
        }
      })
      .catch(function (wreErr) {
        console.error('问答异常：', wreErr);
        wreThinking.remove();
        wreAppendBubble('请求失败，请检查后端服务是否启动', 'err');
      })
      .finally(function () {
        wreAskBtn.disabled = false;
        wreAskInput.focus();
      });
  }

  wreUploadForm.addEventListener('submit', wreUpload);
  wreAskForm.addEventListener('submit', wreAsk);
  wreLoadFiles();
})();
