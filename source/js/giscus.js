(function () {
  function initGiscus() {
    var host = document.querySelector('.main-inner');
    if (!host || host.querySelector('.giscus-comment')) return;

    var box = document.createElement('div');
    box.className = 'giscus-comment';
    host.appendChild(box);

    var script = document.createElement('script');
    script.src = 'https://giscus.app/client.js';
    script.crossOrigin = 'anonymous';
    script.async = true;

    var data = {
      repo: 'xhackff/xhackff.github.io',
      repoId: 'R_kgDOWFieBw',
      category: 'Announcements',
      categoryId: 'DIC_kwDOWFieB84DN-qe',
      mapping: 'pathname',
      strict: '0',
      reactionsEnabled: '1',
      emitMetadata: '0',
      inputPosition: 'bottom',
      theme: 'preferred_color_scheme',
      lang: 'zh-CN'
    };

    Object.keys(data).forEach(function (key) {
      script.dataset[key] = data[key];
    });

    box.appendChild(script);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGiscus);
  } else {
    initGiscus();
  }
})();
