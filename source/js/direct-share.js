(function () {
  var labels = {
    qq: 'QQ好友',
    wechat: '微信',
    douyin: '抖音',
    kuaishou: '快手',
    toutiao: '头条'
  };

  function showToast(message) {
    var toast = document.querySelector('.share-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'share-toast';
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('show');
    window.setTimeout(function () {
      toast.classList.remove('show');
    }, 1800);
  }

  function fallbackCopy(text) {
    var textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      showToast('链接已复制，可粘贴到对应 App');
    } catch (error) {
      showToast('复制失败，请手动复制地址栏链接');
    }
    document.body.removeChild(textarea);
  }

  function copyLink(url) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () {
        showToast('链接已复制，可粘贴到对应 App');
      }).catch(function () {
        fallbackCopy(url);
      });
    } else {
      fallbackCopy(url);
    }
  }

  function bindShareButtons() {
    var kit = document.querySelector('.social-like');
    if (!kit) return;

    var pageUrl = window.location.href;

    var handlers = {
      qq: function () { copyLink(pageUrl); },
      wechat: function () { copyLink(pageUrl); },
      douyin: function () { copyLink(pageUrl); },
      kuaishou: function () { copyLink(pageUrl); },
      toutiao: function () { copyLink(pageUrl); }
    };

    kit.querySelectorAll('a[class*="a2a_button_"]').forEach(function (button) {
      var match = button.className.match(/a2a_button_([a-z]+)/);
      var key = match ? match[1] : '';
      if (!handlers[key]) return;

      button.textContent = labels[key] || key;
      button.classList.add('share-domestic');
      button.setAttribute('target', '_blank');
      button.setAttribute('rel', 'noopener');

      button.addEventListener('click', function (event) {
        event.preventDefault();
        handlers[key]();
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindShareButtons);
  } else {
    bindShareButtons();
  }
  document.addEventListener('page:loaded', bindShareButtons);
})();
