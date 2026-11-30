// Shared by the published 3D page and its build template.
(() => {
  const latitude = 39.69;
  const longitude = 113.68;
  const radians = Math.PI / 180;
  const timeZone = 'Asia/Shanghai';
  const timeFormat = new Intl.DateTimeFormat('zh-CN', {
    timeZone,
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  });
  const dateFormat = new Intl.DateTimeFormat('zh-CN', {
    timeZone, calendar: 'gregory', year: 'numeric', month: 'long', day: 'numeric',
  });
  const lunarFormat = new Intl.DateTimeFormat('zh-CN', {
    timeZone, calendar: 'chinese', year: 'numeric', month: 'long', day: 'numeric',
  });
  const branches = '子丑寅卯辰巳午未申酉戌亥';
  const digits = '一二三四五六七八九十';

  function lunarDate(now) {
    const parts = lunarFormat.formatToParts(now);
    const get = type => parts.find(part => part.type === type)?.value;
    const day = Number(get('day'));
    let dayName;
    if (day <= 10) dayName = '初' + digits[day - 1];
    else if (day < 20) dayName = '十' + digits[day - 11];
    else if (day === 20) dayName = '二十';
    else if (day < 30) dayName = '廿' + digits[day - 21];
    else dayName = '三十';
    return '农历 ' + get('yearName') + '年' + get('month') + dayName;
  }
  const endpoint = new URL('https://api.open-meteo.com/v1/forecast');
  endpoint.search = new URLSearchParams({
    latitude, longitude, timezone: timeZone,
    current: 'weather_code,cloud_cover,temperature_2m',
  }).toString();

  // Approximate solar position from UTC and geographic coordinates.
  function sunPosition(date) {
    const year = date.getUTCFullYear();
    const day = (date - Date.UTC(year, 0, 1)) / 86400000;
    const angle = 2 * Math.PI * (day - 0.5) / ((Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000);
    const equation = 229.18 * (0.000075 + 0.001868 * Math.cos(angle) - 0.032077 * Math.sin(angle)
      - 0.014615 * Math.cos(2 * angle) - 0.040849 * Math.sin(2 * angle));
    const declination = 0.006918 - 0.399912 * Math.cos(angle) + 0.070257 * Math.sin(angle)
      - 0.006758 * Math.cos(2 * angle) + 0.000907 * Math.sin(2 * angle)
      - 0.002697 * Math.cos(3 * angle) + 0.00148 * Math.sin(3 * angle);
    const hour = ((day % 1 * 1440 + equation + 4 * longitude) / 4 - 180) * radians;
    const lat = latitude * radians;
    const elevation = Math.asin(Math.sin(lat) * Math.sin(declination)
      + Math.cos(lat) * Math.cos(declination) * Math.cos(hour)) / radians;
    const bearing = Math.atan2(Math.sin(hour), Math.cos(hour) * Math.sin(lat)
      - Math.tan(declination) * Math.cos(lat)) / radians + 180;
    // Three.js spherical coordinates start at +z. The city map has north at -z.
    return { elevation, azimuth: 180 - bearing, night: elevation < -0.83 };
  }

  // Low-precision lunar orbit, with the principal perturbations and local parallax.
  // Reference: https://www.stjarnhimlen.se/comp/ppcomp.html
  function moonPosition(date) {
    const days = (date - Date.UTC(1999, 11, 31)) / 86400000;
    const sin = a => Math.sin(a * radians);
    const cos = a => Math.cos(a * radians);
    const atan = (y, x) => Math.atan2(y, x) / radians;
    const node = 125.1228 - 0.0529538083 * days;
    const periapsis = 318.0634 + 0.1643573223 * days;
    const mean = 115.3654 + 13.0649929509 * days;
    const eccentricity = 0.0549;
    const eccentric = mean + eccentricity / radians * sin(mean) * (1 + eccentricity * cos(mean));
    const x = cos(eccentric) - eccentricity;
    const y = sin(eccentric) * Math.sqrt(1 - eccentricity ** 2);
    const argument = atan(y, x) + periapsis;
    const sunMean = 356.047 + 0.9856002585 * days;
    const sunLongitude = sunMean + 282.9404 + 0.0000470935 * days;
    const elongation = mean + periapsis + node - sunLongitude;
    const latitudeArg = mean + periapsis;
    const lon = node + atan(sin(argument) * cos(5.1454), cos(argument))
      - 1.274 * sin(mean - 2 * elongation) + 0.658 * sin(2 * elongation) - 0.186 * sin(sunMean);
    const lat = Math.asin(sin(argument) * sin(5.1454)) / radians - 0.173 * sin(latitudeArg - 2 * elongation);
    const obliquity = 23.4393 - 0.0000003563 * days;
    const eqX = cos(lon) * cos(lat);
    const eqY = sin(lon) * cos(lat) * cos(obliquity) - sin(lat) * sin(obliquity);
    const eqZ = sin(lon) * cos(lat) * sin(obliquity) + sin(lat) * cos(obliquity);
    const sidereal = 280.46061837 + 360.98564736629 * (days - 1.5) + longitude;
    const hour = sidereal - atan(eqY, eqX);
    const declination = Math.asin(eqZ) / radians;
    const altitude = Math.asin(sin(latitude) * sin(declination)
      + cos(latitude) * cos(declination) * cos(hour)) / radians;
    const parallax = Math.asin(1 / (60.2666 * Math.hypot(x, y))) / radians;
    return {
      elevation: altitude - parallax * cos(altitude),
      azimuth: -atan(sin(hour), cos(hour) * sin(latitude) - Math.tan(declination * radians) * cos(latitude)),
    };
  }

  function describe({ weather_code: code, cloud_cover, temperature_2m: temperature }) {
    const snow = [71, 73, 75, 77, 85, 86].includes(code);
    const thunder = [95, 96, 99].includes(code);
    const rain = thunder || [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code);
    const fog = code === 45 || code === 48;
    const kind = snow ? 'snow' : rain ? 'rain' : 'sun';
    const label = snow ? '降雪' : thunder ? '雷雨' : rain ? '降雨' : fog ? '雾'
      : ['晴', '少云', '多云', '阴'][code] ?? '天气未知';
    const clouds = Math.max(0, Math.min(100, cloud_cover)) / 100;
    return { kind, label, fog, clouds, temperature };
  }

  function start(clock, date, lunar, shichen, status, apply) {
    let weather = null;
    let unavailable = false;
    let pending = false;
    let nextFetch = 0;
    let lastMinute;
    // 昼夜：sync = 跟浑源当地真实时间走；day / night = 手动固定（浑源时间 10:30 / 21:30）
    let mode = 'sync';
    try { mode = localStorage.getItem('hunyuan-daynight') || 'sync'; } catch {}
    if (!['sync', 'day', 'night'].includes(mode)) mode = 'sync';
    const shownTime = real => {
      if (mode === 'sync') return real;
      const ymd = new Date(+real + 8 * 3600000);   // 浑源 = UTC+8
      const h = mode === 'day' ? 10.5 : 21.5;
      return new Date(Date.UTC(ymd.getUTCFullYear(), ymd.getUTCMonth(), ymd.getUTCDate()) + (h - 8) * 3600000);
    };
    const buttons = [...document.querySelectorAll('[data-daynight]')];
    const mark = () => buttons.forEach(b => { const on = b.dataset.daynight === mode; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    buttons.forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.daynight;
      try { localStorage.setItem('hunyuan-daynight', mode); } catch {}
      mark(); tick(true);
    }));
    mark();
    function tick(force = false) {
      const now = new Date();
      clock.dateTime = now.toISOString();
      clock.textContent = timeFormat.format(now);
      const minute = Math.floor(+now / 60000);
      if (force || minute !== lastMinute) {
        lastMinute = minute;
        date.textContent = dateFormat.format(now);
        lunar.textContent = lunarDate(now);
        const hour = Number(timeFormat.formatToParts(now).find(part => part.type === 'hour').value);
        shichen.textContent = branches[Math.floor((hour + 1) / 2) % 12] + '时';
        const t = shownTime(now);
        const tHour = mode === 'sync' ? hour : mode === 'day' ? 10 : 21;
        const sun = sunPosition(t);
        apply(sun, weather, { hour: tHour, moon: moonPosition(t) });
        status.textContent = (sun.night ? '夜间' : '白天') + (mode === 'sync' ? '' : '（手动）') + ' · ' + (weather
          ? weather.label + ' · ' + Math.round(weather.temperature) + ' °C' + (unavailable ? '（上次天气）' : '')
          : unavailable ? '天气暂不可用' : '正在获取天气…');
      }
    }
    async function refresh() {
      if (pending || Date.now() < nextFetch || document.hidden) return;
      pending = true;
      try {
        const response = await fetch(endpoint, { signal: AbortSignal.timeout(10000) });
        if (!response.ok) throw new Error('Weather HTTP ' + response.status);
        const { current } = await response.json();
        if (!current || ![current.weather_code, current.cloud_cover, current.temperature_2m].every(Number.isFinite)) {
          throw new Error('Missing current weather');
        }
        weather = describe(current);
        unavailable = false;
        nextFetch = Date.now() + 15 * 60000;
      } catch {
        unavailable = true;
        nextFetch = Date.now() + 60000;
      } finally {
        pending = false;
        tick(true);
      }
    }
    function update() {
      if (document.hidden) return;
      tick();
      void refresh();
    }
    tick(true);
    void refresh();
    setInterval(update, 1000);
    document.addEventListener('visibilitychange', update);
    window.addEventListener('online', () => {
      if (unavailable) nextFetch = 0;
      update();
    });
  }

  window.hunyuanEnvironment = { start };
})();
