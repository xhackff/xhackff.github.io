(function () {
  'use strict';

  const DEFAULT_CONFIG = {
    id: 'novel',
    title: '小说配乐',
    musicBase: '/music/',
    storageKey: 'novel-music-player-v1',
    match: { slugs: [], pathIncludes: [], tags: [] },
    songs: []
  };

  const PLAY_MODES = {
    shuffle: { label: '随机播放', icon: '🔀' },
    sequence: { label: '列表循环', icon: '🔁' },
    single: { label: '单曲循环', icon: '🔂' },
    order: { label: '顺序播放', icon: '⏭' }
  };
  const MODE_ORDER = ['shuffle', 'sequence', 'single', 'order'];

  const players = new Map();
  let activePlayer = null;

  function getConfigs() {
    const configs = Array.isArray(window.NOVEL_MUSIC_CONFIG) ? window.NOVEL_MUSIC_CONFIG : [];
    return configs
      .filter((config) => config && Array.isArray(config.songs) && config.songs.length)
      .map((config) => Object.assign({}, DEFAULT_CONFIG, config, {
        match: Object.assign({ slugs: [], pathIncludes: [], tags: [] }, config.match || {})
      }));
  }

  function getPageTags() {
    const tags = new Set();
    document.querySelectorAll('.post-tags a[href*="/tags/"], .post-tags a[rel="tag"]').forEach((element) => {
      const tag = (element.textContent || '').replace(/^#\s*/, '').trim();
      if (tag) tags.add(tag);
    });
    return Array.from(tags);
  }

  function detectActiveId(configs, pageTags) {
    const matchedByTag = configs.find((config) =>
      (config.match.tags || []).some((tag) => pageTags.includes(tag))
    );
    return matchedByTag ? matchedByTag.id : '';
  }

  function matchesConfig(config, context) {
    const path = window.location.pathname;
    const slugs = (config.match.slugs || []).filter(Boolean);
    const includes = (config.match.pathIncludes || []).filter(Boolean);
    const activeId = context.activeId || '';
    const pageTags = context.pageTags || [];
    return includes.some((item) => path.includes(item)) ||
      slugs.some((slug) => path.includes(`/${slug}/`)) ||
      (Boolean(activeId) && config.id === activeId) ||
      (config.match.tags || []).some((tag) => pageTags.includes(tag));
  }

  function readState(storageKey) {
    try {
      return JSON.parse(localStorage.getItem(storageKey) || '{}');
    } catch (error) {
      return {};
    }
  }

  function writeState(storageKey, patch) {
    const next = Object.assign(readState(storageKey), patch);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch (error) {
      // 隐私模式或存储受限不影响播放。
    }
  }

  function shuffleIndex(current, length) {
    if (length < 2) return 0;
    let next = current;
    while (next === current) {
      next = Math.floor(Math.random() * length);
    }
    return next;
  }

  function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return '00:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function createPlayer(config) {
    const state = readState(config.storageKey);
    const audio = document.createElement('audio');
    audio.preload = 'metadata';
    audio.volume = Number.isFinite(state.volume) ? state.volume : 0.25;
    audio.controls = false;
    audio.draggable = false;
    audio.setAttribute('controlslist', 'nodownload noremoteplayback');
    audio.setAttribute('disablepictureinpicture', '');
    audio.addEventListener('contextmenu', (event) => event.preventDefault());
    audio.addEventListener('dragstart', (event) => event.preventDefault());
    document.body.appendChild(audio);

    const panel = document.createElement('aside');
    panel.className = 'pw-player';
    panel.hidden = true;
    panel.setAttribute('aria-label', `${config.title}播放器`);
    panel.innerHTML = `
      <button class="pw-disc" type="button" aria-expanded="false" aria-controls="pwPanelBody" aria-label="打开${config.title}播放器">
        <span class="pw-tonearm" aria-hidden="true"></span>
        <span class="pw-record" aria-hidden="true">
          <span class="pw-record-label"><span class="pw-record-mark">♪</span></span>
        </span>
      </button>
      <div class="pw-body" id="pwPanelBody">
        <div class="pw-head">
          <div class="pw-title" data-role="title"></div>
          <button class="pw-close" type="button" aria-label="收起播放器">×</button>
        </div>
        <div class="pw-time">
          <span data-role="current">00:00</span>
          <span data-role="duration">00:00</span>
        </div>
        <div class="pw-controls">
          <button data-role="mode" type="button" aria-label="播放模式" title="随机播放">🔀</button>
          <button data-role="prev" type="button" aria-label="上一首">⏮</button>
          <button data-role="play" type="button" aria-label="播放或暂停">播放</button>
          <button data-role="next" type="button" aria-label="下一首">⏭</button>
        </div>
        <label class="pw-volume">
          <span>音量</span>
          <input data-role="volume" type="range" min="0" max="1" step="0.01" value="${audio.volume}">
        </label>
        <div class="pw-playlist" data-role="playlist"></div>
        <p class="pw-notice">仅用于本站在线试听，请勿下载、转录或二次传播。</p>
      </div>
    `;
    document.body.appendChild(panel);

    const refs = {
      title: panel.querySelector('[data-role="title"]'),
      current: panel.querySelector('[data-role="current"]'),
      duration: panel.querySelector('[data-role="duration"]'),
      mode: panel.querySelector('[data-role="mode"]'),
      prev: panel.querySelector('[data-role="prev"]'),
      play: panel.querySelector('[data-role="play"]'),
      next: panel.querySelector('[data-role="next"]'),
      volume: panel.querySelector('[data-role="volume"]'),
      playlist: panel.querySelector('[data-role="playlist"]'),
      disc: panel.querySelector('.pw-disc'),
      close: panel.querySelector('.pw-close')
    };

    const player = {
      config,
      audio,
      panel,
      refs,
      index: Number.isInteger(state.index) && state.index >= 0 && state.index < config.songs.length ? state.index : 0,
      playMode: PLAY_MODES[state.playMode] ? state.playMode : 'shuffle',
      dragState: null,
      visible: false
    };

    function updateActiveSong() {
      const song = config.songs[player.index];
      refs.title.textContent = song.title;
      refs.playlist.querySelectorAll('.pw-song').forEach((item, i) => {
        item.classList.toggle('active', i === player.index);
      });
    }

    function updateModeButton() {
      const mode = PLAY_MODES[player.playMode] || PLAY_MODES.shuffle;
      refs.mode.textContent = mode.icon;
      refs.mode.title = mode.label;
      refs.mode.setAttribute('aria-label', `${mode.label}，点击切换`);
      refs.mode.classList.toggle('is-active', player.playMode !== 'order');
    }

    function updateProgress() {
      if (!Number.isFinite(audio.duration)) return;
      refs.current.textContent = formatTime(audio.currentTime);
      refs.duration.textContent = formatTime(audio.duration);
    }

    function saveProgress() {
      if (!audio.src || !Number.isFinite(audio.currentTime) || audio.currentTime <= 0) return;
      writeState(config.storageKey, {
        index: player.index,
        currentTime: audio.currentTime,
        volume: audio.volume,
        playMode: player.playMode
      });
    }

    function restoreProgress() {
      const saved = readState(config.storageKey);
      const time = Number(saved.currentTime);
      if (Number.isFinite(time) && time > 1 && audio.duration && time < audio.duration - 1) {
        audio.currentTime = time;
      }
    }

    function requireGesture() {
      refs.play.textContent = '点击继续';
      panel.classList.add('needs-gesture');
      if (!panel.classList.contains('expanded')) {
        panel.classList.add('expanded');
        refs.disc.setAttribute('aria-expanded', 'true');
      }
    }

    function attemptPlay() {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.then(() => {
          panel.classList.remove('needs-gesture');
        }).catch(() => {
          requireGesture();
        });
      }
    }

    function loadSong(autoplay, resumeTime) {
      const song = config.songs[player.index];
      audio.src = `${config.musicBase}${song.file}`;
      updateActiveSong();
      writeState(config.storageKey, { index: player.index, volume: audio.volume });

      const shouldResume = Number.isFinite(resumeTime) && resumeTime > 1;
      if (shouldResume) {
        const seek = () => {
          if (Number.isFinite(audio.duration) && resumeTime < audio.duration - 1) {
            audio.currentTime = resumeTime;
          }
          audio.removeEventListener('loadedmetadata', seek);
        };
        audio.addEventListener('loadedmetadata', seek);
      }

      if (autoplay) {
        attemptPlay();
      }
    }

    function renderPlaylist() {
      refs.playlist.innerHTML = '';
      config.songs.forEach((song, i) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'pw-song';
        item.textContent = song.title;
        item.addEventListener('click', () => {
          player.index = i;
          loadSong(true);
        });
        refs.playlist.appendChild(item);
      });
    }

    function startDrag(event) {
      if (event.button !== undefined && event.button !== 0) return;
      const rect = refs.disc.getBoundingClientRect();
      player.dragState = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        left: rect.left,
        top: rect.top,
        moved: false
      };
      refs.disc.setPointerCapture(event.pointerId);
      panel.classList.add('dragging');
    }

    function moveDrag(event) {
      if (!player.dragState || event.pointerId !== player.dragState.pointerId) return;
      const dx = event.clientX - player.dragState.startX;
      const dy = event.clientY - player.dragState.startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) player.dragState.moved = true;
      if (!player.dragState.moved) return;

      const size = refs.disc.offsetWidth;
      const maxLeft = Math.max(8, window.innerWidth - size - 8);
      const maxTop = Math.max(8, window.innerHeight - size - 8);
      const left = Math.min(maxLeft, Math.max(8, player.dragState.left + dx));
      const top = Math.min(maxTop, Math.max(8, player.dragState.top + dy));
      panel.style.left = `${left}px`;
      panel.style.top = `${top}px`;
      panel.style.right = 'auto';
      panel.style.bottom = 'auto';
    }

    function endDrag(event) {
      if (!player.dragState || event.pointerId !== player.dragState.pointerId) return;
      try {
        refs.disc.releasePointerCapture(event.pointerId);
      } catch (error) {
        // 指针已释放时忽略。
      }
      panel.classList.remove('dragging');
      const moved = player.dragState.moved;
      player.dragState = null;
      if (moved) {
        setTimeout(() => {
          refs.disc.dataset.dragged = 'true';
        }, 0);
      }
    }

    audio.addEventListener('ended', () => {
      if (player.playMode === 'single') {
        loadSong(true);
        return;
      }
      if (player.playMode === 'shuffle') {
        player.index = shuffleIndex(player.index, config.songs.length);
      } else if (player.playMode === 'sequence') {
        player.index = (player.index + 1) % config.songs.length;
      } else if (player.index < config.songs.length - 1) {
        player.index += 1;
      } else {
        audio.pause();
        return;
      }
      loadSong(true);
    });

    audio.addEventListener('play', () => {
      refs.play.textContent = '暂停';
      panel.classList.add('is-playing');
      panel.classList.remove('needs-gesture');
      refs.disc.setAttribute('aria-label', `暂停${config.title}`);
      writeState(config.storageKey, { playing: true, index: player.index, volume: audio.volume });
    });

    audio.addEventListener('pause', () => {
      refs.play.textContent = '播放';
      panel.classList.remove('is-playing');
      refs.disc.setAttribute('aria-label', `播放${config.title}`);
      writeState(config.storageKey, { playing: false, index: player.index, volume: audio.volume });
    });

    audio.addEventListener('loadedmetadata', () => {
      updateProgress();
      restoreProgress();
    });
    audio.addEventListener('timeupdate', updateProgress);
    audio.addEventListener('timeupdate', saveProgress);
    window.addEventListener('pagehide', saveProgress);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') saveProgress();
    });

    refs.play.addEventListener('click', () => {
      if (!audio.src) loadSong(false);
      if (audio.paused) {
        attemptPlay();
      } else {
        audio.pause();
      }
    });

    refs.prev.addEventListener('click', () => {
      player.index = (player.index - 1 + config.songs.length) % config.songs.length;
      loadSong(true);
    });

    refs.next.addEventListener('click', () => {
      if (player.playMode === 'shuffle') {
        player.index = shuffleIndex(player.index, config.songs.length);
      } else {
        player.index = (player.index + 1) % config.songs.length;
      }
      loadSong(true);
    });

    refs.mode.addEventListener('click', () => {
      const currentPosition = MODE_ORDER.indexOf(player.playMode);
      player.playMode = MODE_ORDER[(currentPosition + 1) % MODE_ORDER.length];
      writeState(config.storageKey, { playMode: player.playMode });
      updateModeButton();
    });

    refs.volume.addEventListener('input', () => {
      audio.volume = Number(refs.volume.value);
      writeState(config.storageKey, { volume: audio.volume });
    });

    refs.disc.addEventListener('click', (event) => {
      if (refs.disc.dataset.dragged === 'true') {
        event.preventDefault();
        event.stopPropagation();
        refs.disc.dataset.dragged = 'false';
        return;
      }
      const expanded = panel.classList.toggle('expanded');
      refs.disc.setAttribute('aria-expanded', String(expanded));
      if (expanded && audio.paused) {
        if (!audio.src) loadSong(false);
        attemptPlay();
      }
    });

    refs.disc.addEventListener('pointerdown', startDrag);
    refs.disc.addEventListener('pointermove', moveDrag);
    refs.disc.addEventListener('pointerup', endDrag);
    refs.disc.addEventListener('pointercancel', endDrag);

    refs.close.addEventListener('click', () => {
      panel.classList.remove('expanded');
      refs.disc.setAttribute('aria-expanded', 'false');
    });

    panel.addEventListener('contextmenu', (event) => event.preventDefault());
    panel.addEventListener('dragstart', (event) => event.preventDefault());

    renderPlaylist();
    updateActiveSong();
    updateModeButton();
    return player;
  }

  function showPlayer(player) {
    player.visible = true;
    player.panel.hidden = false;
    requestAnimationFrame(() => player.panel.classList.add('is-visible'));
  }

  function saveProgressFor(player) {
    if (!player.audio.src || !Number.isFinite(player.audio.currentTime) || player.audio.currentTime <= 0) return;
    writeState(player.config.storageKey, {
      index: player.index,
      currentTime: player.audio.currentTime,
      volume: player.audio.volume,
      playMode: player.playMode
    });
  }

  function hidePlayer(player) {
    saveProgressFor(player);
    player.visible = false;
    player.panel.classList.remove('expanded', 'is-visible');
    player.panel.hidden = true;
    player.audio.pause();
    player.audio.removeAttribute('src');
    player.audio.load();
    writeState(player.config.storageKey, { playing: false });
  }

  function syncRoute() {
    const configs = getConfigs();
    const pageTags = getPageTags();
    const activeId = detectActiveId(configs, pageTags);
    window.NOVEL_MUSIC_ACTIVE = activeId;
    const context = { activeId, pageTags };
    const matched = configs.find((config) => matchesConfig(config, context));

    players.forEach((player, id) => {
      if (!matched || player.config.id !== matched.id) hidePlayer(player);
    });

    if (!matched) {
      activePlayer = null;
      return;
    }

    let player = players.get(matched.id);
    if (!player) {
      player = createPlayer(matched);
      players.set(matched.id, player);
    }
    activePlayer = player;

    const state = readState(matched.storageKey);
    if (Number.isFinite(state.volume)) {
      player.audio.volume = state.volume;
      player.refs.volume.value = state.volume;
    }
    if (PLAY_MODES[state.playMode]) {
      player.playMode = state.playMode;
      player.refs.mode.textContent = PLAY_MODES[state.playMode].icon;
      player.refs.mode.title = PLAY_MODES[state.playMode].label;
      player.refs.mode.setAttribute('aria-label', `${PLAY_MODES[state.playMode].label}，点击切换`);
      player.refs.mode.classList.toggle('is-active', state.playMode !== 'order');
    }
    if (Number.isInteger(state.index) && state.index >= 0 && state.index < matched.songs.length) {
      player.index = state.index;
    }
    player.refs.title.textContent = matched.songs[player.index].title;
    player.refs.playlist.querySelectorAll('.pw-song').forEach((item, i) => {
      item.classList.toggle('active', i === player.index);
    });

    if (!player.audio.src) {
      const song = matched.songs[player.index];
      player.audio.src = `${matched.musicBase}${song.file}`;
      if (Number.isFinite(state.currentTime) && state.currentTime > 1) {
        const seek = () => {
          if (Number.isFinite(player.audio.duration) && state.currentTime < player.audio.duration - 1) {
            player.audio.currentTime = state.currentTime;
          }
          player.audio.removeEventListener('loadedmetadata', seek);
        };
        player.audio.addEventListener('loadedmetadata', seek);
      }
    }
    showPlayer(player);

    const playPromise = player.audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.then(() => {
        player.panel.classList.remove('needs-gesture');
      }).catch(() => {
        player.refs.play.textContent = '点击继续';
        player.panel.classList.add('needs-gesture');
        if (!player.panel.classList.contains('expanded')) {
          player.panel.classList.add('expanded');
          player.refs.disc.setAttribute('aria-expanded', 'true');
        }
      });
    }
  }

  function init() {
    if (window.__novelMusicPlayerInitialized) return;
    window.__novelMusicPlayerInitialized = true;
    syncRoute();
    window.addEventListener('pjax:success', syncRoute);
    window.addEventListener('popstate', syncRoute);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
