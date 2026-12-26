(function () {
  'use strict';

  const STORAGE_KEY = 'parallel-world-music-player-v1';
  const MUSIC_BASE = '/music/parallel-world/';
  const SONGS = [
    { title: '风来的时候', file: '01_when-the-wind-comes.mp3' },
    { title: '屋檐下的信', file: '02_letter-under-the-eaves.mp3' },
    { title: '榆阳的雪', file: '03_snow-in-yuyang.mp3' },
    { title: '长夜寄', file: '04_long-night-letter.mp3' },
    { title: '岸边信吉他变奏', file: '05_riverbank-letter-guitar-variation.mp3' },
    { title: '风漫岸', file: '06_wind-across-the-riverbank.mp3' }
  ];

  const isParallelWorld = () => {
    const path = window.location.pathname;
    return path.includes('/parallel-world/') ||
      path.includes('/fdb9ef/') ||
      /\/(?:fdb9ef|e8d45a|17a610|3fbf89|53ff87|4dbd0c|b15a3b|e8f84a|b9bc3f|05f69a|8101d6|b0a1c5|78b2b8|af7de3|f8bff0|2c7d94|d91f3a|m8x2kp|tritlw)\//.test(path);
  };

  const readState = () => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch (error) {
      return {};
    }
  };

  const writeState = (patch) => {
    const next = Object.assign(readState(), patch);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (error) {
      // 隐私模式或存储受限不影响播放。
    }
  };

  const shuffleIndex = (current) => {
    if (SONGS.length < 2) return 0;
    let next = current;
    while (next === current) {
      next = Math.floor(Math.random() * SONGS.length);
    }
    return next;
  };

  let audio = document.getElementById('parallelWorldAudio');
  let panel = document.getElementById('parallelWorldPlayer');
  let titleEl = document.getElementById('pwCurrentTitle');
  let playBtn = document.getElementById('pwPlayPause');
  let prevBtn = document.getElementById('pwPrev');
  let nextBtn = document.getElementById('pwNext');
  let volumeEl = document.getElementById('pwVolume');
  let listEl = document.getElementById('pwPlaylist');
  let toggleBtn = document.getElementById('pwToggle');
  let index = 0;
  let initialized = false;

  function ensureAudio() {
    if (audio) return;
    audio = document.createElement('audio');
    audio.id = 'parallelWorldAudio';
    audio.preload = 'metadata';
    audio.volume = 0.25;
    audio.controls = false;
    audio.draggable = false;
    audio.setAttribute('controlslist', 'nodownload noremoteplayback');
    audio.setAttribute('disablepictureinpicture', '');
    document.body.appendChild(audio);

    // 仅降低普通用户右键保存、拖拽保存和媒体菜单下载的可能。
    audio.addEventListener('contextmenu', (event) => event.preventDefault());
    audio.addEventListener('dragstart', (event) => event.preventDefault());

    audio.addEventListener('ended', () => {
      index = shuffleIndex(index);
      loadSong(true);
    });

    audio.addEventListener('play', () => {
      playBtn.textContent = '暂停';
      panel.classList.add('is-playing');
      panel.classList.remove('needs-gesture');
      writeState({ playing: true, index, volume: audio.volume });
    });

    audio.addEventListener('pause', () => {
      playBtn.textContent = '播放';
      panel.classList.remove('is-playing');
      writeState({ playing: false, index, volume: audio.volume });
    });

    audio.addEventListener('loadedmetadata', () => {
      updateProgress();
    });

    audio.addEventListener('timeupdate', updateProgress);
  }

  function updateProgress() {
    const current = document.getElementById('pwCurrentTime');
    const duration = document.getElementById('pwDuration');
    if (!current || !duration || !Number.isFinite(audio.duration)) return;
    current.textContent = formatTime(audio.currentTime);
    duration.textContent = formatTime(audio.duration);
  }

  function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return '00:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function renderPlaylist() {
    listEl.innerHTML = '';
    SONGS.forEach((song, i) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'pw-song';
      item.dataset.index = String(i);
      item.textContent = song.title;
      item.addEventListener('click', () => {
        index = i;
        loadSong(true);
      });
      listEl.appendChild(item);
    });
  }

  function updateActiveSong() {
    titleEl.textContent = SONGS[index].title;
    listEl.querySelectorAll('.pw-song').forEach((item, i) => {
      item.classList.toggle('active', i === index);
    });
  }

  function loadSong(autoplay) {
    audio.src = MUSIC_BASE + SONGS[index].file;
    updateActiveSong();
    writeState({ index, volume: audio.volume });
    if (autoplay) {
      audio.play().then(() => {
        panel.classList.remove('needs-gesture');
      }).catch(() => {
        playBtn.textContent = '开启配乐';
        panel.classList.add('needs-gesture');
      });
    }
  }

  function showPlayer() {
    if (!panel) return;
    panel.hidden = false;
    requestAnimationFrame(() => panel.classList.add('is-visible'));
  }

  function tryAutoPlay() {
    if (!audio || !audio.src) return;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // 浏览器拦截自动播放时，保留手动播放按钮。
        playBtn.textContent = '开启配乐';
        panel.classList.add('needs-gesture');
      });
    }
  }

  function hidePlayer() {
    if (!panel) return;
    panel.classList.remove('is-visible');
    panel.hidden = true;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    writeState({ playing: false });
  }

  function mountPlayer() {
    ensureAudio();
    if (panel) return;

    panel = document.createElement('aside');
    panel.id = 'parallelWorldPlayer';
    panel.className = 'pw-player';
    panel.hidden = true;
    panel.setAttribute('aria-label', '平行世界小说背景音乐播放器');
    panel.innerHTML = `
      <button class="pw-toggle" id="pwToggle" type="button" aria-expanded="false" aria-controls="pwPanelBody">
        <span class="pw-note">♪</span>
        <span class="pw-toggle-text">平行世界配乐</span>
      </button>
      <div class="pw-body" id="pwPanelBody">
        <div class="pw-head">
          <div class="pw-title" id="pwCurrentTitle">风来的时候</div>
          <button class="pw-close" id="pwClose" type="button" aria-label="关闭播放器">×</button>
        </div>
        <div class="pw-time">
          <span id="pwCurrentTime">00:00</span>
          <span id="pwDuration">00:00</span>
        </div>
        <div class="pw-controls">
          <button id="pwPrev" type="button" aria-label="上一首">⏮</button>
          <button id="pwPlayPause" type="button" aria-label="播放或暂停">播放</button>
          <button id="pwNext" type="button" aria-label="下一首">⏭</button>
        </div>
        <label class="pw-volume">
          <span>音量</span>
          <input id="pwVolume" type="range" min="0" max="1" step="0.01" value="0.25">
        </label>
        <div class="pw-playlist" id="pwPlaylist"></div>
        <p class="pw-notice">仅用于本站在线试听，请勿下载、转录或二次传播。</p>
      </div>
    `;
    document.body.appendChild(panel);

    titleEl = document.getElementById('pwCurrentTitle');
    playBtn = document.getElementById('pwPlayPause');
    prevBtn = document.getElementById('pwPrev');
    nextBtn = document.getElementById('pwNext');
    volumeEl = document.getElementById('pwVolume');
    listEl = document.getElementById('pwPlaylist');
    toggleBtn = document.getElementById('pwToggle');

    renderPlaylist();

    playBtn.addEventListener('click', () => {
      if (!audio.src) loadSong(false);
      if (audio.paused) {
        audio.play().catch(() => {});
        panel.classList.remove('needs-gesture');
      } else {
        audio.pause();
      }
    });

    prevBtn.addEventListener('click', () => {
      index = (index - 1 + SONGS.length) % SONGS.length;
      loadSong(true);
    });

    nextBtn.addEventListener('click', () => {
      index = shuffleIndex(index);
      loadSong(true);
    });

    volumeEl.addEventListener('input', () => {
      audio.volume = Number(volumeEl.value);
      writeState({ volume: audio.volume });
    });

    toggleBtn.addEventListener('click', () => {
      const expanded = panel.classList.toggle('expanded');
      toggleBtn.setAttribute('aria-expanded', String(expanded));

      // 首次点击“平行世界配乐”本身也视为用户手势，直接尝试播放。
      if (expanded && audio.paused) {
        if (!audio.src) loadSong(false);
        audio.play().then(() => {
          panel.classList.remove('needs-gesture');
        }).catch(() => {
          panel.classList.add('needs-gesture');
        });
      }
    });

    document.getElementById('pwClose').addEventListener('click', () => {
      hidePlayer();
    });

    // 播放器区域不提供右键菜单；不影响页面正文正常复制。
    panel.addEventListener('contextmenu', (event) => event.preventDefault());
    panel.addEventListener('dragstart', (event) => event.preventDefault());
  }

  function syncRoute() {
    if (isParallelWorld()) {
      mountPlayer();
      const state = readState();
      if (Number.isInteger(state.index) && state.index >= 0 && state.index < SONGS.length) {
        index = state.index;
      }
      if (Number.isFinite(state.volume)) {
        audio.volume = state.volume;
        volumeEl.value = state.volume;
      }
      if (!audio.src) {
        loadSong(false);
      } else {
        updateActiveSong();
      }
      showPlayer();
      tryAutoPlay();
    } else {
      hidePlayer();
    }
  }

  function init() {
    if (initialized) return;
    initialized = true;
    ensureAudio();
    syncRoute();

    window.addEventListener('pjax:success', syncRoute);
    window.addEventListener('pjax:send', () => {
      // Pjax 切换期间保留音频；仅在最终路由不属于小说时停止。
    });
    window.addEventListener('popstate', syncRoute);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
