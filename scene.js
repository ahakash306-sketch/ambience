const scene = document.querySelector('#scene');
const view = document.querySelector('.view');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const state = { monitor: false, lamp: true, sound: false };
const labels = { monitor: 'Monitor', lamp: 'Desk lamp', sound: 'Forest sound' };
let audio;
const seatNotice = document.querySelector('#seat-notice');
let seatNoticeTimer;
let soundBusy = false;

function render(control) {
  scene.classList.toggle(control + '-on', state[control]);
  document.querySelectorAll('[data-control="' + control + '"]').forEach(button => {
    button.setAttribute('aria-pressed', String(state[control]));
  });
}
Object.keys(state).forEach(render);

for (let index = 0; index < 26; index++) {
  const mote = document.createElement('i');
  mote.className = 'mote';
  mote.style.left = (25 + Math.random() * 51) + '%';
  mote.style.top = (23 + Math.random() * 62) + '%';
  mote.style.setProperty('--time', (3 + Math.random() * 5) + 's');
  mote.style.setProperty('--delay', (-Math.random() * 8) + 's');
  document.querySelector('#motes').append(mote);
}

let aimX = 0, aimY = 0, x = 0, y = 0;
let frame = 0;
function moveScene() {
  x += (aimX - x) * .095;
  y += (aimY - y) * .095;
  if (Math.abs(aimX - x) + Math.abs(aimY - y) < .003) {
    x = aimX;
    y = aimY;
    frame = 0;
  } else {
    frame = requestAnimationFrame(moveScene);
  }
  scene.style.setProperty('--x', (-x * Math.min(innerWidth * .023, 32)) + 'px');
  scene.style.setProperty('--y', (-y * Math.min(innerHeight * .022, 22)) + 'px');
  scene.style.setProperty('--pitch', (y * 2.1) + 'deg');
  scene.style.setProperty('--yaw', (-x * 2.6) + 'deg');
}
function aim(nextX, nextY) {
  aimX = nextX;
  aimY = nextY;
  if (!frame) frame = requestAnimationFrame(moveScene);
}
let drag;
view.addEventListener('pointerdown', event => {
  if (event.pointerType === 'mouse' || event.target.closest('button, #music') || reducedMotion.matches) return;
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
  view.setPointerCapture(event.pointerId);
});
view.addEventListener('pointermove', event => {
  if (reducedMotion.matches || !document.querySelector('#music').hidden) return;
  if (event.pointerType === 'mouse') {
    aim(event.clientX / innerWidth * 2 - 1, event.clientY / innerHeight * 2 - 1);
  } else if (drag?.id === event.pointerId) {
    const clamp = value => Math.max(-1, Math.min(1, value));
    aim(clamp((event.clientX - drag.x) / 95), clamp((event.clientY - drag.y) / 95));
  }
});
for (const eventName of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  view.addEventListener(eventName, event => {
    if (drag?.id !== event.pointerId) return;
    drag = undefined;
    aim(0, 0);
  });
}
view.addEventListener('pointerleave', () => { if (!drag) aim(0, 0); });
reducedMotion.addEventListener('change', () => aim(0, 0));

const chair = document.querySelector('#chair');
const seatToggle = document.querySelector('#seat-toggle');
const clearingView = document.querySelector('#clearing');
const seatedImage = document.querySelector('.seated-image');
let seatPending = false;

async function setSeated(seated) {
  if (seatPending) return;
  const status = document.querySelector('#status');
  if (seated) {
    seatPending = true;
    try {
      await seatedImage.decode();
    } catch {
      status.textContent = 'The seated view could not load. Try again.';
      return;
    } finally {
      seatPending = false;
    }
  }
  clearingView.classList.toggle('is-seated', seated);
  chair.hidden = seated;
  if (seated) {
    window.clearTimeout(seatNoticeTimer);
    seatNotice.hidden = true;
  } else {
    document.querySelector('#music').hidden = true;
    state.monitor = false;
    render('monitor');
  }
  const seatLabel = seated ? 'Stand up' : 'Take a seat';
  seatToggle.setAttribute('aria-label', seatLabel);
  seatToggle.setAttribute('aria-pressed', String(seated));
  seatToggle.title = seatLabel;
  status.textContent = seated ? 'Seated at the desk' : 'Back in the forest clearing';
  if (seated) seatToggle.focus({ preventScroll: true });
  aim(0, 0);
}

chair.addEventListener('click', () => setSeated(true));
document.querySelector('#youtube-launch').addEventListener('click', async () => {
  if (!state.monitor) return;
  if (!clearingView.classList.contains('is-seated')) await setSeated(true);
  if (state.monitor && clearingView.classList.contains('is-seated')) {
    document.querySelector('#music').hidden = false;
    aim(0, 0);
  }
});
seatToggle.addEventListener('click', () => setSeated(!clearingView.classList.contains('is-seated')));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.querySelector('#music').hidden && clearingView.classList.contains('is-seated')) setSeated(false);
});

function createForestSound() {
  const context = new (window.AudioContext || window.webkitAudioContext)();
  const master = context.createGain();
  master.gain.value = 0;
  master.connect(context.destination);

  function noiseLayer(smoothing, filterType, frequency) {
    const buffer = context.createBuffer(2, context.sampleRate * 8, context.sampleRate);
    for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
      const samples = buffer.getChannelData(channel);
      let previous = 0;
      for (let index = 0; index < samples.length; index++) {
        previous = previous * smoothing + (Math.random() * 2 - 1) * (1 - smoothing);
        const edgeFade = Math.min(1, index / 320, (samples.length - 1 - index) / 320);
        samples[index] = previous * edgeFade;
      }
    }
    const noise = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    filter.type = filterType;
    filter.frequency.value = frequency;
    gain.gain.value = 0;
    noise.buffer = buffer;
    noise.loop = true;
    noise.connect(filter).connect(gain).connect(master);
    noise.start();
    return { filter, gain: gain.gain };
  }

  const breeze = noiseLayer(.94, 'lowpass', 740);
  const rain = noiseLayer(.12, 'bandpass', 2300);
  const drizzle = context.createGain();
  drizzle.gain.value = 0;
  drizzle.connect(master);
  const thunder = noiseLayer(.8, 'lowpass', 95);
  const gust = context.createOscillator();
  const gustDepth = context.createGain();
  gust.frequency.value = .16;
  gustDepth.gain.value = 150;
  gust.connect(gustDepth).connect(breeze.filter.frequency);
  gust.start();

  const backgroundWindLevel = .25;
  const weatherMix = {
    clear:  { wind: .46, rain: 0,   wildlife: 1,   cutoff: 740 },
    cloudy: { wind: .58, rain: 0,   wildlife: .7,  cutoff: 650 },
    fog:    { wind: .24, rain: 0,   wildlife: .4,  cutoff: 410 },
    rain:   { wind: .40, rain: .055, wildlife: .16, cutoff: 570, rainTone: 1550 },
    snow:   { wind: .26, rain: 0,   wildlife: 0,   cutoff: 440 },
    storm:  { wind: .79, rain: .29, wildlife: 0,   cutoff: 880 },
  };
  const dayMix = {
    morning: { pause: 3100, pitch: 2000, level: .041, insects: false },
    noon:    { pause: 6200, pitch: 2300, level: .027, insects: false },
    evening: { pause: 4000, pitch: 3600, level: .017, insects: true },
    night:   { pause: 7200, pitch: 3000, level: .012, insects: true },
  };
  const clearing = document.querySelector('#clearing');
  let enabled = false;
  let wildlifeTimer, thunderTimer;
  let drizzleReady = false;
  let drizzleRequest;

  function loadDrizzle() {
    drizzleRequest ??= fetch('light-rain.mp3')
      .then(response => {
        if (!response.ok) throw new Error('Rain recording unavailable');
        return response.arrayBuffer();
      })
      .then(bytes => context.decodeAudioData(bytes))
      .then(buffer => {
        const recording = context.createBufferSource();
        recording.buffer = buffer;
        recording.loop = true;
        recording.connect(drizzle);
        recording.start();
        drizzleReady = true;
        updateMix();
      })
      .catch(() => {
        drizzleRequest = undefined;
      });
  }

  function chirp(day, weather) {
    const start = context.currentTime + .05;
    const panner = context.createStereoPanner();
    panner.pan.value = Math.random() * 1.4 - .7;
    panner.connect(master);
    const count = day.insects ? 5 : 2 + Math.floor(Math.random() * 3);
    const pitch = day.pitch * (.85 + Math.random() * .3);
    const duration = day.insects ? .047 : .135;
    const spacing = day.insects ? .068 : .17;
    for (let index = 0; index < count; index++) {
      const time = start + index * spacing;
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.frequency.setValueAtTime(pitch, time);
      oscillator.frequency.exponentialRampToValueAtTime(pitch * (day.insects ? 1.04 : 1.26), time + .023);
      oscillator.frequency.exponentialRampToValueAtTime(pitch * (day.insects ? .98 : .79), time + duration);
      envelope.gain.setValueAtTime(0, time);
      envelope.gain.linearRampToValueAtTime(day.level * weather.wildlife, time + .018);
      envelope.gain.linearRampToValueAtTime(0, time + duration);
      oscillator.connect(envelope).connect(panner);
      if (index === count - 1) oscillator.onended = () => panner.disconnect();
      oscillator.start(time);
      oscillator.stop(time + duration);
    }
    wildlifeTimer = setTimeout(() => chirp(day, weather), day.pause / weather.wildlife + Math.random() * 2800);
  }

  function rumble() {
    const now = context.currentTime;
    thunder.gain.setTargetAtTime(.32, now, .48);
    thunder.gain.setTargetAtTime(0, now + 1.1, .78);
    thunderTimer = setTimeout(rumble, 13000 + Math.random() * 15000);
  }

  function updateMix() {
    const weather = weatherMix[clearing.dataset.weather] ?? weatherMix.clear;
    const day = dayMix[clearing.dataset.period] ?? dayMix.noon;
    const now = context.currentTime;
    clearTimeout(wildlifeTimer);
    clearTimeout(thunderTimer);
    thunder.gain.cancelScheduledValues(now);
    thunder.gain.setTargetAtTime(0, now, .3);
    breeze.gain.setTargetAtTime(weather.wind * backgroundWindLevel, now, .55);
    breeze.filter.frequency.setTargetAtTime(weather.cutoff, now, .55);
    const isDrizzle = weather === weatherMix.rain;
    if (isDrizzle && enabled && !drizzleReady) loadDrizzle();
    rain.gain.setTargetAtTime(isDrizzle && drizzleReady ? 0 : weather.rain, now, .55);
    drizzle.gain.setTargetAtTime(isDrizzle && drizzleReady ? .19 : 0, now, .55);
    rain.filter.frequency.setTargetAtTime(weather.rainTone ?? 2300, now, .55);
    if (enabled && weather.wildlife > 0) wildlifeTimer = setTimeout(() => chirp(day, weather), 650);
    if (enabled && weather === weatherMix.storm) thunderTimer = setTimeout(rumble, 3600);
  }

  const observer = new MutationObserver(updateMix);
  observer.observe(clearing, { attributeFilter: ['data-period', 'data-weather'] });

  return {
    async setEnabled(value) {
      if (value) await context.resume();
      enabled = value;
      master.gain.setTargetAtTime(value ? .22 : 0, context.currentTime, .18);
      updateMix();
    },
  };
}

document.querySelectorAll('[data-control]').forEach(button => {
  button.addEventListener('click', async () => {
    const control = button.dataset.control;
    if (control === 'monitor' && !clearingView.classList.contains('is-seated')) {
      window.clearTimeout(seatNoticeTimer);
      seatNotice.hidden = false;
      seatNoticeTimer = window.setTimeout(() => { seatNotice.hidden = true; }, 3000);
      return;
    }
    const next = !state[control];
    const status = document.querySelector('#status');
    if (control === 'sound') {
      if (soundBusy) return;
      soundBusy = true;
      try {
        audio ??= createForestSound();
        await audio.setEnabled(next);
      } catch {
        status.textContent = 'Forest sound is unavailable in this browser.';
        return;
      } finally {
        soundBusy = false;
      }
    }
    if (control === 'monitor' && !next) document.querySelector('#music').hidden = true;
    state[control] = next;
    render(control);
    status.textContent = labels[control] + (next ? ' on' : ' off');
  });
});

if (matchMedia('(pointer: coarse) and (max-width: 700px), (pointer: coarse) and (max-height: 500px)').matches) {
  const notice = document.querySelector('#mobile-notice');
  notice.hidden = false;
  window.setTimeout(() => { notice.hidden = true; }, 3000);
}

const fullscreenToggle = document.querySelector('#fullscreen-toggle');
const fullscreenNotice = document.querySelector('#fullscreen-notice');
let fullscreenNoticeTimer;

document.addEventListener('fullscreenchange', () => {
  const active = document.fullscreenElement === document.documentElement;
  const label = active ? 'Exit fullscreen' : 'Enter fullscreen';
  fullscreenToggle.setAttribute('aria-pressed', String(active));
  fullscreenToggle.setAttribute('aria-label', label);
  fullscreenToggle.title = label;
});

fullscreenToggle.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    window.clearTimeout(fullscreenNoticeTimer);
    fullscreenNotice.textContent = 'Fullscreen is unavailable in this browser view.';
    fullscreenNotice.hidden = false;
    fullscreenNoticeTimer = window.setTimeout(() => { fullscreenNotice.hidden = true; }, 3000);
  }
});
