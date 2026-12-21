---
title: 关于与联系
slug: about01
date: 2026-12-21 22:40:00
layout: page
comments: false
---

## 关于本站

这里记录技术笔记、文化随笔、阅读指南与平行世界连载。首页按时间展示文章列表；分类、标签和归档可以从顶部导航进入，按主题查找对应内容。

## 联系方式

| 平台 | 账号 / 链接 |
| --- | --- |
| 邮箱 | [h.acker@qq.com](mailto:h.acker@qq.com) |
| QQ | [发起 QQ 临时会话](https://wpa.qq.com/msgrd?v=3&uin=464431062&site=qq&menu=yes)（账号：464431062） |
| 微信 | x-i-w-e-i（点击下方“微信加好友”可扫码添加） |
| 抖音 | [抖音主页](https://v.douyin.com/LMD-8Xl2k-E/) |
| GitHub | [xhackff](https://github.com/xhackff) |

<div class="site-reward contact-wechat">
  <button type="button" class="site-reward-open" aria-controls="wechat-friend-modal" aria-expanded="false">
    <i class="fab fa-weixin" aria-hidden="true"></i> 微信加好友
  </button>

  <div class="site-reward-modal" id="wechat-friend-modal" aria-hidden="true">
    <div class="site-reward-mask" data-reward-close></div>
    <div class="site-reward-panel" role="dialog" aria-modal="true" aria-labelledby="wechat-friend-title">
      <button type="button" class="site-reward-close" data-reward-close aria-label="关闭微信好友二维码弹窗">×</button>
      <h3 id="wechat-friend-title">微信加好友</h3>
      <div class="site-reward-qrs">
        <figure>
          <img src="/images/wechat-friend-qr.jpg" alt="微信加好友二维码">
          <figcaption>微信好友</figcaption>
        </figure>
      </div>
    </div>
  </div>
</div>

## 打赏支持

如果文章对你有帮助，可以点击按钮查看收款码。二维码保持完整显示，不做拉伸裁切；页面仅展示收款码，不存放支付密码或账号密钥。

<div class="site-reward">
  <button type="button" class="site-reward-open" aria-controls="site-reward-modal" aria-expanded="false">
    <i class="fa fa-heart" aria-hidden="true"></i> 赞赏支持
  </button>

  <div class="site-reward-modal" id="site-reward-modal" aria-hidden="true">
    <div class="site-reward-mask" data-reward-close></div>
    <div class="site-reward-panel" role="dialog" aria-modal="true" aria-labelledby="site-reward-title">
      <button type="button" class="site-reward-close" data-reward-close aria-label="关闭赞赏弹窗">×</button>
      <h3 id="site-reward-title">赞赏支持</h3>
      <div class="site-reward-qrs">
        <figure>
          <img src="/images/alipay-qr.jpg" alt="支付宝收款码">
          <figcaption>支付宝</figcaption>
        </figure>
        <figure>
          <img src="/images/wechat-qr.jpg" alt="微信支付收款码">
          <figcaption>微信支付</figcaption>
        </figure>
      </div>
    </div>
  </div>
</div>

<script>
(function () {
  document.querySelectorAll('.site-reward').forEach(function (entry) {
    var modal = entry.querySelector('.site-reward-modal');
    var openBtn = entry.querySelector('.site-reward-open');
    var closeEls = entry.querySelectorAll('[data-reward-close]');
    if (!modal || !openBtn) return;

    function openModal() {
      modal.classList.add('active');
      modal.setAttribute('aria-hidden', 'false');
      openBtn.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
    }

    function closeModal() {
      modal.classList.remove('active');
      modal.setAttribute('aria-hidden', 'true');
      openBtn.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    }

    openBtn.addEventListener('click', openModal);
    closeEls.forEach(function (el) { el.addEventListener('click', closeModal); });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && modal.classList.contains('active')) closeModal();
    });
  });
})();
</script>

> 以上信息用于文章交流与内容反馈。请勿发送无关广告、骚扰信息或未经请求的文件。博客昵称、简介、头像、图标和联系方式统一放在站点配置与本页维护；后续替换图片时只需更新图片路径。
