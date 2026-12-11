import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Line } from 'react-chartjs-2';
import {
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
} from 'chart.js';
import './Service.scss';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

const API_KEY = import.meta.env.VITE_WEATHER_API_KEY;
const API_ROOT = 'https://api.openweathermap.org';

const aqiLevels = {
  1: { label: 'Juda yaxshi', advice: 'Havo sifati toza. Ochiq havoda bemalol vaqt o‘tkazishingiz mumkin.' },
  2: { label: 'Yaxshi', advice: 'Havo sifati yaxshi. Kundalik faoliyatni odatdagidek davom ettiring.' },
  3: { label: 'O‘rtacha', advice: 'Sezgir insonlar uzoq vaqt tashqarida bo‘lishni cheklashi mumkin.' },
  4: { label: 'Yomon', advice: 'Tashqarida uzoq qolmang. Sezgir insonlar niqob taqishi tavsiya etiladi.' },
  5: { label: 'Juda yomon', advice: 'Tashqaridagi faollikni kamaytiring va derazalarni yopiq tuting.' },
};

async function requestJson(url, signal) {
  const response = await fetch(url, { signal });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Ma’lumotlarni yuklab bo‘lmadi.');
  return data;
}

function formatTime(timestamp, timezone = 0) {
  return new Intl.DateTimeFormat('uz-UZ', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(new Date((timestamp + timezone) * 1000));
}

function weatherIcon(description = '') {
  const value = description.toLowerCase();
  if (value.includes('clear')) return '☀️';
  if (value.includes('cloud')) return '☁️';
  if (value.includes('rain') || value.includes('drizzle')) return '🌧️';
  if (value.includes('snow')) return '❄️';
  if (value.includes('thunderstorm')) return '⛈️';
  if (value.includes('mist') || value.includes('fog') || value.includes('haze')) return '🌫️';
  return '🌤️';
}

const Service = () => {
  const { city: routeCity = '' } = useParams();
  const city = decodeURIComponent(routeCity);
  const navigate = useNavigate();
  const [weather, setWeather] = useState(null);
  const [aqi, setAqi] = useState(null);
  const [hourly, setHourly] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const loadWeather = useCallback(async (signal) => {
    if (!city) {
      setError('Shahar tanlanmagan. Bosh sahifadan shaharni qidiring.');
      setLoading(false);
      return;
    }
    if (!API_KEY) {
      setError('Ob-havo xizmati sozlanmagan. API kalitini tekshiring.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const locations = await requestJson(
        `${API_ROOT}/geo/1.0/direct?q=${encodeURIComponent(city)}&limit=1&appid=${API_KEY}`,
        signal,
      );
      if (!locations.length) throw new Error('Bu nomdagi shahar topilmadi.');

      const { lat, lon } = locations[0];
      const [current, air, forecast] = await Promise.all([
        requestJson(`${API_ROOT}/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`, signal),
        requestJson(`${API_ROOT}/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${API_KEY}`, signal),
        requestJson(`${API_ROOT}/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`, signal),
      ]);

      setWeather(current);
      setAqi(air.list?.[0]?.main?.aqi ?? null);
      setHourly((forecast.list || []).slice(0, 8));
    } catch (requestError) {
      if (requestError.name !== 'AbortError') setError(requestError.message || 'Xatolik yuz berdi. Qayta urinib ko‘ring.');
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [city]);

  useEffect(() => {
    const controller = new AbortController();
    loadWeather(controller.signal);
    return () => controller.abort();
  }, [loadWeather, refreshKey]);

  const chartData = {
    labels: hourly.map((entry) => formatTime(entry.dt, weather?.timezone || 0)),
    datasets: [{
      label: 'Harorat (°C)',
      data: hourly.map((entry) => entry.main.temp),
      borderColor: '#1677d2',
      backgroundColor: 'rgba(22, 119, 210, .12)',
      pointBackgroundColor: '#1677d2',
      pointRadius: 3,
      fill: true,
      tension: .35,
    }],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: { mode: 'index', intersect: false } },
    scales: {
      y: { ticks: { callback: (value) => `${value}°` }, grid: { color: 'rgba(120, 140, 160, .15)' } },
      x: { grid: { display: false } },
    },
  };

  const aqiInfo = aqiLevels[aqi];
  const advice = aqi >= 4
    ? aqiInfo?.advice
    : weather?.main?.temp >= 35
      ? 'Havo issiq. Yetarli suv iching va quyosh tig‘ida uzoq qolmang.'
      : weather?.main?.temp <= 0
        ? 'Havo sovuq. Tashqariga chiqqanda issiq kiyining.'
        : 'Ob-havo sayr qilish uchun qulay ko‘rinadi.';

  if (loading && !weather) {
    return <main className="service"><div className="container service-state" role="status">Ob-havo ma’lumotlari yuklanmoqda…</div></main>;
  }

  if (error && !weather) {
    return (
      <main className="service">
        <div className="container service-state">
          <p className="service-error" role="alert">{error}</p>
          <button className="service-button" onClick={() => navigate('/')}>Bosh sahifaga qaytish</button>
        </div>
      </main>
    );
  }

  return (
    <main className="service">
      <div className="container">
        <header className="service-header">
          <div>
            <p className="service-eyebrow">OB-HAVO TAHLILI</p>
            <h1>{weather?.name || city}{weather?.sys?.country ? `, ${weather.sys.country}` : ''}</h1>
            <p className="service-updated">Joriy ob-havo va yaqin 24 soatlik prognoz</p>
          </div>
          <div className="service-actions">
            <button className="service-button secondary" onClick={() => navigate(-1)}>Orqaga</button>
            <button className="service-button" onClick={() => setRefreshKey((value) => value + 1)} disabled={loading}>
              {loading ? 'Yangilanmoqda…' : 'Yangilash'}
            </button>
          </div>
        </header>

        {error && <p className="service-error" role="alert">Yangilashda xatolik: {error}</p>}

        <section className="service-hero" aria-label="Joriy ob-havo">
          <div className="service-current">
            <span className="service-weather-icon" aria-hidden="true">{weatherIcon(weather?.weather?.[0]?.description)}</span>
            <div>
              <p className="service-temperature">{Math.round(weather?.main?.temp ?? 0)}°</p>
              <p className="service-description">{weather?.weather?.[0]?.description || 'Ob-havo ma’lumoti'}</p>
            </div>
          </div>
          <p className="service-feels">His qilinishi <strong>{Math.round(weather?.main?.feels_like ?? 0)}°C</strong></p>
        </section>

        <section className="service-metrics" aria-label="Asosiy ko‘rsatkichlar">
          <article className="metric-card"><span>Namlik</span><strong>{weather?.main?.humidity ?? '—'}%</strong></article>
          <article className="metric-card"><span>Shamol tezligi</span><strong>{weather?.wind?.speed ?? '—'} m/s</strong></article>
          <article className="metric-card"><span>Bosim</span><strong>{weather?.main?.pressure ?? '—'} hPa</strong></article>
          <article className="metric-card"><span>Ko‘rish masofasi</span><strong>{weather?.visibility != null ? `${(weather.visibility / 1000).toFixed(1)} km` : '—'}</strong></article>
        </section>

        <section className="service-section forecast-section">
          <div className="section-heading"><div><p className="service-eyebrow">SOATLAR BO‘YICHA</p><h2>Keyingi 24 soat</h2></div><span>3 soatlik qadamlar</span></div>
          <div className="hourly-grid">
            {hourly.map((entry) => (
              <article className="hour-card" key={entry.dt}>
                <time>{formatTime(entry.dt, weather?.timezone || 0)}</time>
                <span className="hour-icon" aria-hidden="true">{weatherIcon(entry.weather?.[0]?.description)}</span>
                <strong>{Math.round(entry.main.temp)}°</strong>
                <span className="hour-desc">{entry.weather?.[0]?.description}</span>
                <span className="hour-humidity">Namlik {entry.main.humidity}%</span>
              </article>
            ))}
          </div>
          {hourly.length > 0 && <div className="chart-box"><h3>Harorat o‘zgarishi</h3><div className="chart-area"><Line data={chartData} options={chartOptions} /></div></div>}
        </section>

        <div className="service-lower-grid">
          <section className="service-section air-section">
            <div className="section-heading"><div><p className="service-eyebrow">HAVO SIFATI</p><h2>Havo sifati indeksi</h2></div></div>
            {aqiInfo ? <><div className={`aqi-reading level-${aqi}`}><strong>{aqi}</strong><span>{aqiInfo.label}</span><small>5 dan</small></div><p className="service-note">{aqiInfo.advice}</p></> : <p className="service-note">Havo sifati ma’lumoti hozircha mavjud emas.</p>}
          </section>

          <section className="service-section advice-section">
            <p className="service-eyebrow">BUGUN UCHUN</p>
            <h2>Foydali tavsiya</h2>
            <p className="service-note">{advice}</p>
            <div className="sun-times">
              <div><span>Quyosh chiqishi</span><strong>{weather?.sys?.sunrise ? formatTime(weather.sys.sunrise, weather.timezone) : '—'}</strong></div>
              <div><span>Quyosh botishi</span><strong>{weather?.sys?.sunset ? formatTime(weather.sys.sunset, weather.timezone) : '—'}</strong></div>
            </div>
          </section>
        </div>

        <section className="service-section details-section">
          <div className="section-heading"><div><p className="service-eyebrow">BATAFSIL</p><h2>Qo‘shimcha ko‘rsatkichlar</h2></div></div>
          <div className="details-grid">
            <article className="detail-card"><h3>Harorat</h3><p><span>Minimal</span><strong>{Math.round(weather?.main?.temp_min ?? 0)}°C</strong></p><p><span>Maksimal</span><strong>{Math.round(weather?.main?.temp_max ?? 0)}°C</strong></p></article>
            <article className="detail-card"><h3>Shamol</h3><p><span>Yo‘nalish</span><strong>{weather?.wind?.deg != null ? `${weather.wind.deg}°` : '—'}</strong></p><p><span>Kuchayishi</span><strong>{weather?.wind?.gust != null ? `${weather.wind.gust} m/s` : '—'}</strong></p></article>
            <article className="detail-card"><h3>Osmon</h3><p><span>Bulutlilik</span><strong>{weather?.clouds?.all ?? '—'}%</strong></p><p><span>Ko‘rinish</span><strong>{weather?.visibility != null ? `${(weather.visibility / 1000).toFixed(1)} km` : '—'}</strong></p></article>
            <article className="detail-card"><h3>Joylashuv</h3><p><span>Koordinatalar</span><strong>{weather?.coord ? `${weather.coord.lat.toFixed(2)}, ${weather.coord.lon.toFixed(2)}` : '—'}</strong></p><p><span>Vaqt zonasi</span><strong>{weather?.timezone != null ? `UTC${weather.timezone >= 0 ? '+' : ''}${weather.timezone / 3600}` : '—'}</strong></p></article>
          </div>
        </section>
      </div>
    </main>
  );
};

export default Service;
