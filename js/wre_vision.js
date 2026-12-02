// 姓名：王如恩 | 学号：24002120528 | 时间：2026-11-25 | 大模型：GLM
// 图像识别逻辑：选择图片 → FileReader 本地预览 → POST /api/wre_vision → 展示描述
// 在浏览器控制台输出发送给大模型的数据（base64 截断）与接收自大模型的数据

(function () {
  var wreImageInput = document.getElementById('wre_image_input');
  var wrePreviewWrap = document.getElementById('wre_preview_wrap');
  var wrePreview = document.getElementById('wre_preview');
  var wreVisionBtn = document.getElementById('wre_vision_btn');
  var wreForm = document.getElementById('wre_vision_form');
  var wreUploadTip = document.getElementById('wre_upload_tip');
  var wreResultBody = document.getElementById('wre_result_body');

  // 选择图片：本地预览（FileReader），不经过服务器
  wreImageInput.addEventListener('change', function () {
    var wreFile = wreImageInput.files[0];
    if (!wreFile) return;
    if (!/^image\/(jpeg|png|webp)$/.test(wreFile.type)) {
      wreShowTip('仅支持 JPG / PNG / WebP 格式', false);
      return;
    }
    if (wreFile.size > 8 * 1024 * 1024) {
      wreShowTip('图片大小不能超过 8MB', false);
      return;
    }
    wreShowTip('已选择：' + wreFile.name + '（' + Math.round(wreFile.size / 1024) + ' KB）', true);
    var wreReader = new FileReader();
    wreReader.onload = function (wreEvent) {
      wrePreview.src = wreEvent.target.result;
      wrePreviewWrap.hidden = false;
      wreVisionBtn.disabled = false;
    };
    wreReader.readAsDataURL(wreFile);
  });

  // 显示提示（wreOk: true 绿 / false 红 / null 灰）
  function wreShowTip(wreMsg, wreOk) {
    wreUploadTip.textContent = wreMsg;
    wreUploadTip.className = 'wre_upload_tip' + (wreOk === true ? '' : wreOk === false ? ' wre_tip_err' : '');
  }

  // 提交识别
  wreForm.addEventListener('submit', function (wreEvent) {
    wreEvent.preventDefault();
    var wreFile = wreImageInput.files[0];
    if (!wreFile) {
      wreShowTip('请先选择一张图片', false);
      return;
    }
    wreVisionBtn.disabled = true;
    wreResultBody.textContent = '正在识别图片，请稍候…';
    wreResultBody.className = 'wre_result_body';

    var wreFormData = new FormData();
    wreFormData.append('wre_image', wreFile);

    // 发送给大模型的数据输出到浏览器控制台（base64 截断）
    console.log('===== [wre_vision] 发送给大模型的数据 =====');
    console.log({
      wre_platform: 'siliconflow',
      wre_image: wreFile.name,
      wre_type: wreFile.type,
      wre_size: wreFile.size + ' 字节'
    });

    fetch('http://localhost:8528/api/wre_vision', { method: 'POST', body: wreFormData })
      .then(function (wreRes) { return wreRes.json(); })
      .then(function (wreData) {
        // 接收自大模型的数据输出到浏览器控制台
        console.log('===== [wre_vision] 接收自大模型的数据 =====');
        console.log(wreData);
        if (wreData.code === 0) {
          wreResultBody.textContent = wreData.data.wre_reply;
        } else {
          wreResultBody.textContent = wreData.msg || '识别失败';
          wreResultBody.className = 'wre_result_body wre_result_err';
          console.error('图像识别失败：', wreData.msg);
        }
      })
      .catch(function (wreErr) {
        console.error('请求异常：', wreErr);
        wreResultBody.textContent = '请求失败，请检查后端服务是否启动';
        wreResultBody.className = 'wre_result_body wre_result_err';
      })
      .finally(function () {
        wreVisionBtn.disabled = false;
      });
  });
})();
