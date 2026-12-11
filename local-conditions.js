const clearing = document.querySelector('#clearing');
const periodSelect = document.querySelector('#scene-period');
const weatherSelect = document.querySelector('#scene-weather');
const periodIcon = document.querySelector('#period-icon');
const weatherIcon = document.querySelector('#weather-icon');
const particles = document.querySelector('.weather-particles');
for (let index = 0; index < 72; index++) {
  const particle = document.createElement('i');
  particle.style.left = (index * 100 / 72) + '%';
  particle.style.setProperty('--delay', (-Math.random() * 20) + 's');
  particle.style.setProperty('--variation', Math.random().toFixed(3));
  particles.append(particle);
}

function updateScenePeriod() {
  clearing.dataset.period = periodSelect.value;
  periodIcon.setAttribute('href', '#time-' + periodSelect.value);
}

function updateSceneWeather() {
  clearing.dataset.weather = weatherSelect.value;
  weatherIcon.setAttribute('href', '#weather-' + weatherSelect.value);
}

periodSelect.addEventListener('change', updateScenePeriod);
weatherSelect.addEventListener('change', updateSceneWeather);
updateScenePeriod();
updateSceneWeather();
