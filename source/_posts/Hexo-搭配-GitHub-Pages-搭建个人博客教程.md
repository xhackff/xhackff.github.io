---
title: Hexo 搭配 GitHub Pages 搭建个人博客教程
slug: 5dd333
tags:
  - Hexo
  - GitHub Pages
  - 博客
  - 教程
categories:
  - 技术指南
date: 2026-12-03 22:25:00
---

# Hexo 搭配 GitHub Pages 搭建个人博客教程

这篇文章用来验证博客发布链路：本地写 Markdown → 生成静态页面 → 推送到 GitHub → Actions 自动构建并上线。

<!-- more -->

## 一、方案概览

- **博客框架**：Hexo，基于 Node.js 的静态博客，用 Markdown 写作，生成纯静态页面，不需要数据库。
- **托管**：GitHub Pages，提供免费的 HTTPS 静态站点托管。
- **自动发布**：GitHub Actions 在推送 `main` 分支后自动构建并发布页面。
- **适用场景**：日常记录心情、心得、随笔，不想买服务器、不想维护数据库。

## 二、环境准备

1. 安装 Node.js（建议 LTS 版本），确认版本：

```bash
node -v
npm -v
```

2. 安装 Hexo 命令行工具：

```bash
npm install -g hexo-cli
hexo version
```

3. 初始化博客目录并安装依赖：

```bash
hexo init blog
cd blog
npm install
```

## 三、站点配置

编辑根目录 `_config.yml`，关键配置如下：

```yaml
title: 博客标题
author: 对外昵称
language: zh-CN
url: https://<你的GitHub用户名>.github.io/<仓库名>/
```

说明：

- `author` 填对外昵称，不要写真实姓名。
- `url` 先占位，等远程仓库建好后替换成正式 Pages 地址。
- 仓库公开时，页面内容访客可见；写作时避免真名、单位、住址、车牌、人脸照片等可定位标识。

## 四、写第一篇文章

新建文章：

```bash
hexo new post "文章标题"
```

文章文件位于 `source/_posts/`，用 Markdown 编辑。示例 front-matter：

```markdown
---
title: 文章标题
date: 2026-12-03 21:35:00
tags: [随笔]
---

正文写在这里。
```

本地生成并预览：

```bash
hexo clean
hexo generate
hexo server
```

浏览器打开 Hexo 提示的本地地址（默认 `http://localhost:4000`）查看页面效果。

## 五、GitHub 仓库与自动发布

### 1. 创建仓库

在 GitHub 新建仓库，Pages 项目页仓库名可按规范取：

```
<你的GitHub用户名>.github.io
```

仓库可以公开；私有仓库也能发布 Pages，但访问者仍然可以看到发布出去的页面内容。

### 2. 配置 GitHub Actions

在仓库内创建工作流文件：

```
.github/workflows/pages.yml
```

工作流内容：

```yaml
name: Pages
on:
  push:
    branches:
      - main
  workflow_dispatch:
permissions:
  pages: write
  id-token: write
  contents: read
concurrency:
  group: pages
  cancel-in-progress: true
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm install
      - run: npx hexo clean
      - run: npx hexo generate
      - uses: actions/upload-pages-artifact@v4
        with:
          path: public
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

### 3. 仓库 Pages 设置

进入仓库 **Settings → Pages**，Source 选择 **GitHub Actions** 并保存。

## 六、git 推送与认证

### 1. 本地初始化

```bash
git init
git config user.name "<对外昵称>"
git config user.email "<用户名>@users.noreply.github.com"
git add -A
git commit -m "init hexo blog"
git branch -M main
git remote add origin https://github.com/<用户名>/<仓库名>.git
```

### 2. 推送认证注意事项

GitHub 不再接受账号密码推送，需要以下任一方式：

- **Personal Access Token（classic）**：勾选 `repo` 和 `workflow` 权限。`workflow` 是推送 Actions 工作流文件所必需；只勾 `repo` 会被拒绝更新 `.github/workflows/` 目录。
- **SSH Key**：本地生成密钥对，公钥添加到 GitHub → Settings → SSH and GPG keys，远程地址改用 SSH。

### 3. 推送代码

```bash
git push -u origin main
```

如果远程已有初始 README，先合并再推送：

```bash
git pull origin main --allow-unrelated-histories --no-edit
git push -u origin main
```

## 七、验证上线

1. 等待仓库 Actions 中 `Pages` 工作流状态变为 **success**。
2. 在 **Settings → Pages** 查看分配的站点地址。项目页地址通常形如：

```
https://<用户名>.github.io/<仓库名>/
```

3. 打开页面，确认标题、昵称、文章列表和正文正常显示。

## 八、日常写新文章

上线后，日常发文流程：

```bash
hexo new post "新文章标题"
# 编辑 source/_posts/ 下的 Markdown 文件
hexo clean && hexo generate
git add .
git commit -m "new post"
git push
```

推送后 Actions 自动构建发布，稍等 1 到 3 分钟即可看到新文章。

## 九、安全与脱敏清单

- 令牌（PAT）只用于推送，不要写进仓库文件；用完在 GitHub 后台撤销。
- 提交邮箱可用 GitHub 提供的匿名 noreply 邮箱。
- 博客公开可见：不写真名、单位、家庭住址、车牌、可定位地名、人脸照片。
- 仓库 `public/` 目录应在 `.gitignore` 中忽略，不上传生成产物。

## 十、常见问题

| 现象 | 原因与处理 |
| --- | --- |
| 推送提示 Repository not found | 核对仓库归属用户名与仓库名，确认仓库已创建成功。 |
| 推送 403 denied | 令牌缺少仓库写权限；classic token 需勾选 `repo`。 |
| 拒绝更新 workflow 文件 | 令牌缺少 `workflow` scope，补勾后重新推送。 |
| Actions 无运行记录 | 确认推送分支为 `main`，工作流文件路径正确。 |
| 页面 404 | 核对 Pages Source 分支与路径，等待构建完成后刷新。 |
