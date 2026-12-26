# 小说配乐目录

每部小说使用一个独立文件夹，例如：

```text
source/music/parallel-world/
  01_when-the-wind-comes.mp3
  02_letter-under-the-eaves.mp3
```

## 新增一部小说的步骤

1. 把 MP3 文件放入 `source/music/<小说英文目录名>/`。
2. 打开 `source/js/novel-music-config.js`，复制一段配置。
3. 修改以下字段：
   - `id`：唯一英文标识，例如 `dahe-song-keeper`。
   - `title`：播放器显示名称。
   - `musicBase`：音频目录，例如 `/music/dahe-song-keeper/`。
   - `storageKey`：本地播放状态键，建议使用 `novel-music-<id>-v1`。
   - `match.slugs`：连载目录页和全部章节页的 slug。
   - `match.pathIncludes`：可选，用于按路径关键词匹配。
   - `songs`：歌名与文件名列表。
4. 重新生成并部署博客。

配置示例：

```js
{
  id: 'dahe-song-keeper',
  title: '大河守歌人配乐',
  musicBase: '/music/dahe-song-keeper/',
  storageKey: 'novel-music-dahe-song-keeper-v1',
  match: {
    slugs: ['目录页slug', '章节slug-1', '章节slug-2'],
    pathIncludes: ['/dahe-song-keeper/']
  },
  songs: [
    { title: '歌曲中文名', file: '01_example.mp3' }
  ]
}
```

播放器会在匹配页面显示左上角可拖动唱片，支持播放/暂停、上一首、下一首、音量、随机播放、列表循环、单曲循环和顺序播放。离开匹配页面时停止播放并隐藏。

音频仅用于本站在线试听；播放器已禁用普通右键、拖拽和原生下载控件，但这不能阻止通过浏览器开发者工具等技术手段获取文件。
