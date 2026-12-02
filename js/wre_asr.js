// 姓名：王如恩 | 学号：24002120528 | 时间：2026-11-25 | 大模型：GLM
// 语音识别逻辑：麦克风录音（MediaRecorder）或上传音频文件 → POST /api/wre_asr → 展示转写文字
// 在浏览器控制台输出发送给大模型的数据与接收自大模型的数据

(function () {
  var wreRecordBtn = document.getElementById('wre_record_btn');
  var wreRecordTime = document.getElementById('wre_record_time');
  var wreRecordTip = document.getElementById('wre_record_tip');
  var wreAudioWrap = document.getElementById('wre_audio_wrap');
  var wreAudioPlayer = document.getElementById('wre_audio_player');
  var wreAudioInput = document.getElementById('wre_audio_input');
  var wreUploadTip = document.getElementById('wre_upload_tip');
  var wreAsrBtn = document.getElementById('wre_asr_btn');
  var wreResultBody = document.getElementById('wre_result_body');

  var wreMediaRecorder = null;
  var wreChunks = [];
  var wreRecordBlob = null;
  var wreTimerId = null;
  var wreSeconds = 0;

  // 显示提示（wreOk: true 绿 / false 红 / null 灰）
  function wreShowTip(wreElem, wreMsg, wreOk) {
    wreElem.textContent = wreMsg;
    wreElem.className = wreElem === wreRecordTip ? 'wre_record_tip' : 'wre_upload_tip';
    if (wreOk === true) wreElem.className += ' wre_tip_ok';
    if (wreOk === false) wreElem.className += ' wre_tip_err';
  }

  // 格式化录音时长
  function wreFormatTime(wreSec) {
    var wreM = Math.floor(wreSec / 60);
    var wreS = wreSec % 60;
    return (wreM < 10 ? '0' : '') + wreM + ':' + (wreS < 10 ? '0' : '') + wreS;
  }

  // 更新识别按钮可用状态
  function wreRefreshBtn() {
    wreAsrBtn.disabled = !(wreRecordBlob || (wreAudioInput.files[0]));
  }

  // 开始 / 停止录音
  wreRecordBtn.addEventListener('click', function () {
    if (wreMediaRecorder && wreMediaRecorder.state === 'recording') {
      wreMediaRecorder.stop();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      wreShowTip(wreRecordTip, '当前浏览器不支持麦克风录音，请使用上传文件方式', false);
      return;
    }
    navigator.mediaDevices.getUserMedia({ audio: true })
      .then(function (wreStream) {
        wreMediaRecorder = new MediaRecorder(wreStream);
        wreChunks = [];
        wreMediaRecorder.ondataavailable = function (wreEvent) {
          if (wreEvent.data.size > 0) wreChunks.push(wreEvent.data);
        };
        wreMediaRecorder.onstop = function () {
          wreStream.getTracks().forEach(function (wreTrack) { wreTrack.stop(); });
          clearInterval(wreTimerId);
          wreRecordBlob = new Blob(wreChunks, { type: wreMediaRecorder.mimeType || 'audio/webm' });
          wreAudioPlayer.src = URL.createObjectURL(wreRecordBlob);
          wreAudioWrap.hidden = false;
          wreRecordBtn.classList.remove('wre_recording');
          wreRecordBtn.innerHTML = '&#127908; 开始录音';
          wreShowTip(wreRecordTip, '录音完成：' + wreFormatTime(wreSeconds) + '，可回放后点击"开始识别"', true);
          wreRefreshBtn();
        };
        wreMediaRecorder.start();
        wreSeconds = 0;
        wreRecordTime.textContent = '00:00';
        wreTimerId = setInterval(function () {
          wreSeconds++;
          wreRecordTime.textContent = wreFormatTime(wreSeconds);
        }, 1000);
        wreRecordBtn.classList.add('wre_recording');
        wreRecordBtn.innerHTML = '&#9209; 停止录音';
        wreShowTip(wreRecordTip, '正在录音…说几句话后点击"停止录音"', null);
        console.log('开始录音（MediaRecorder）');
      })
      .catch(function (wreErr) {
        console.error('获取麦克风失败：', wreErr);
        wreShowTip(wreRecordTip, '无法访问麦克风，请检查浏览器权限设置', false);
      });
  });

  // 选择音频文件
  wreAudioInput.addEventListener('change', function () {
    var wreFile = wreAudioInput.files[0];
    if (!wreFile) return;
    if (wreFile.size > 8 * 1024 * 1024) {
      wreShowTip(wreUploadTip, '音频大小不能超过 8MB', false);
      return;
    }
    wreShowTip(wreUploadTip, '已选择：' + wreFile.name + '（' + Math.round(wreFile.size / 1024) + ' KB）', true);
    wreRefreshBtn();
  });

  // 提交识别
  wreAsrBtn.addEventListener('click', function () {
    var wreBlob = wreRecordBlob || wreAudioInput.files[0];
    if (!wreBlob) {
      wreShowTip(wreUploadTip, '请先录音或选择音频文件', false);
      return;
    }
    var wreExt = wreBlob.name ? wreBlob.name.split('.').pop() : (wreBlob.type.indexOf('webm') !== -1 ? 'webm' : 'wav');
    var wreLabel = wreBlob.name || ('录音.' + wreExt);

    wreAsrBtn.disabled = true;
    wreResultBody.textContent = '正在识别语音，请稍候…';
    wreResultBody.className = 'wre_result_body';

    // 发送给大模型的数据输出到浏览器控制台
    console.log('===== [wre_asr] 发送给大模型的数据 =====');
    console.log({
      wre_platform: 'qiniu',
      wre_model: 'qwen-audio-3.0-asr-flash',
      wre_audio: wreLabel,
      wre_type: wreBlob.type || 'audio',
      wre_size: wreBlob.size + ' 字节'
    });

    var wreFormData = new FormData();
    wreFormData.append('wre_audio', wreBlob, wreLabel);

    fetch('http://localhost:8528/api/wre_asr', { method: 'POST', body: wreFormData })
      .then(function (wreRes) { return wreRes.json(); })
      .then(function (wreData) {
        // 接收自大模型的数据输出到浏览器控制台
        console.log('===== [wre_asr] 接收自大模型的数据 =====');
        console.log(wreData);
        if (wreData.code === 0) {
          var wreText = wreData.data.wre_text || '（未识别到文字）';
          wreResultBody.textContent = wreText + (wreData.data.wre_seconds ? '\n\n（语音时长：' + wreData.data.wre_seconds + ' 秒）' : '');
        } else {
          wreResultBody.textContent = wreData.msg || '识别失败';
          wreResultBody.className = 'wre_result_body wre_result_err';
          console.error('语音识别失败：', wreData.msg);
        }
      })
      .catch(function (wreErr) {
        console.error('请求异常：', wreErr);
        wreResultBody.textContent = '请求失败，请检查后端服务是否启动';
        wreResultBody.className = 'wre_result_body wre_result_err';
      })
      .finally(function () {
        wreAsrBtn.disabled = false;
        wreRefreshBtn();
      });
  });
})();
