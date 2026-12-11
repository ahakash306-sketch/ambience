const musicPanel = document.querySelector('#music');
const musicChoice = document.querySelector('#music-choice');
const musicLink = document.querySelector('#music-link');
const musicStatus = document.querySelector('#music-status');
const musicPlayer = document.querySelector('#music-player');
const musicPicker = musicPanel.querySelector('.music-picker');
const musicBack = document.querySelector('#music-back');
const musicClose = document.querySelector('#music-close');
const monitorSurface = document.querySelector('.screen');

new ResizeObserver(([entry]) => {
  const { width, height } = entry.contentRect;
  musicPanel.classList.toggle('music-expanded', width < 240 || height < 248);
}).observe(monitorSurface);

function loadMusic(kind, id) {
  const embed = new URL('https://www.youtube-nocookie.com/embed/');
  if (kind === 'list') {
    embed.searchParams.set('listType', 'playlist');
    embed.searchParams.set('list', id);
  } else if (kind === 'queue') {
    const [first, ...remaining] = id.split(',');
    embed.pathname += first;
    embed.searchParams.set('playlist', remaining.join(','));
  } else {
    embed.pathname += id;
  }
  embed.searchParams.set('controls', '1');
  embed.searchParams.set('playsinline', '1');

  const frame = document.createElement('iframe');
  frame.title = 'YouTube music player';
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.allow = 'encrypted-media; picture-in-picture; fullscreen';
  frame.allowFullscreen = true;
  frame.src = embed.href;
  musicPlayer.replaceChildren(frame);
  musicPicker.hidden = true;
  musicPlayer.hidden = false;
  musicBack.hidden = false;
  musicBack.focus();
  musicStatus.hidden = true;
}

musicChoice.addEventListener('click', event => {
  const preset = event.target.closest('button[data-music]');
  if (preset) loadMusic(...preset.dataset.music.split(':'));
});

musicLink.addEventListener('submit', event => {
  event.preventDefault();
  const input = document.querySelector('#playlist-url');
  let playlist;
  try {
    const url = new URL(input.value);
    const allowedHosts = ['youtube.com', 'www.youtube.com', 'music.youtube.com', 'm.youtube.com', 'youtu.be'];
    if (url.protocol === 'https:' && allowedHosts.includes(url.hostname)) playlist = url.searchParams.get('list');
  } catch {
    // Report invalid links below.
  }
  if (!playlist || !/^[\w-]{2,150}$/.test(playlist)) {
    musicStatus.textContent = 'Paste a YouTube link that includes a playlist.';
    musicStatus.hidden = false;
    return;
  }
  loadMusic('list', playlist);
});

function showMusicPicker() {
  musicPlayer.replaceChildren();
  musicPlayer.hidden = true;
  musicPicker.hidden = false;
  musicBack.hidden = true;
  musicStatus.hidden = true;
}

musicBack.addEventListener('click', () => {
  showMusicPicker();
  musicChoice.querySelector('button').focus({ preventScroll: true });
});
musicClose.addEventListener('click', () => {
  musicPanel.hidden = true;
  requestAnimationFrame(() => document.querySelector('#youtube-launch').focus({ preventScroll: true }));
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !musicPanel.hidden) musicPanel.hidden = true;
});
new MutationObserver(() => {
  document.querySelector('#youtube-launch').setAttribute('aria-expanded', String(!musicPanel.hidden));
  if (musicPanel.hidden) showMusicPicker();
  else musicClose.focus({ preventScroll: true });
}).observe(musicPanel, { attributeFilter: ['hidden'] });
