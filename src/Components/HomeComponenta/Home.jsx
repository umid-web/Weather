import { useState } from 'react';
import { Link } from 'react-router-dom';
import './Home.scss';

const API_KEY = import.meta.env.VITE_WEATHER_API_KEY;
const API_ROOT = 'https://api.openweathermap.org';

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

async function getJson(url) {
  const response = await fetch(url);
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Ob-havo ma’lumotlarini olish imkoni bo‘lmadi.');
  return data;
}

const Home = () => {
  const [city, setCity] = useState('');
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const getWeather = async (event) => {
    event.preventDefault();
    const query = city.trim();
    if (!query) {
      setError('Shahar nomini kiriting.');
      return;
    }
    if (!API_KEY) {
      setError('Ob-havo xizmati sozlanmagan. API kalitini tekshiring.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const locations = await getJson(`${API_ROOT}/geo/1.0/direct?q=${encodeURIComponent(query)}&limit=1&appid=${API_KEY}`);
      if (!locations.length) throw new Error('Bu nomdagi shahar topilmadi.');
      const { lat, lon } = locations[0];
      const [current, forecastData] = await Promise.all([
        getJson(`${API_ROOT}/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`),
        getJson(`${API_ROOT}/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`),
      ]);

      setWeather(current);
      setForecast((forecastData.list || []).filter((item) => item.dt_txt.includes('12:00:00')).slice(0, 4));
      setCity(current.name || query);
    } catch (requestError) {
      setError(requestError.message || 'Xatolik yuz berdi. Qayta urinib ko‘ring.');
    } finally {
      setLoading(false);
    }
  };

  const clearWeather = () => {
    setWeather(null);
    setForecast([]);
    setCity('');
    setError('');
  };

  return (
    <section className="home">
      <div className="container">
        <p className="eyebrow">WEATHERPRO · OB-HAVO XIZMATI</p>
        <h1 className="title">Ob-havoni oldindan biling</h1>
        <p className="home-subtitle">Shahar nomini kiriting va joriy ob-havo hamda yaqin kunlar prognozini ko‘ring.</p>

        <form className="search-form" onSubmit={getWeather}>
          <label className="sr-only" htmlFor="city-search">Shahar nomi</label>
          <input
            id="city-search"
            type="search"
            placeholder="Masalan, Toshkent"
            value={city}
            onChange={(event) => setCity(event.target.value)}
            disabled={loading}
            autoComplete="off"
          />
          <button type="submit" className="search-button" disabled={loading}>
            {loading && <span className="loading-spinner" aria-hidden="true" />}
            {loading ? 'Qidirilmoqda…' : 'Ob-havoni ko‘rish'}
          </button>
          {weather && <button type="button" className="clear-button" onClick={clearWeather} disabled={loading}>Tozalash</button>}
        </form>

        {error && <p className="error-message" role="alert">{error}</p>}

        {weather && (
          <section className="weather-info" aria-live="polite">
            <div className="weather-heading">
              <div>
                <p className="city">{weather.name}{weather.sys?.country ? `, ${weather.sys.country}` : ''}</p>
                <p className="description">{weather.weather?.[0]?.description || 'Ob-havo ma’lumoti'}</p>
              </div>
              <span className="current-icon" aria-hidden="true">{weatherIcon(weather.weather?.[0]?.description)}</span>
            </div>
            <p className="temp">{Math.round(weather.main.temp)}°C</p>
            <div className="weather-details">
              <div className="detail-item"><span className="label">His qilinadi</span><span className="value">{Math.round(weather.main.feels_like)}°C</span></div>
              <div className="detail-item"><span className="label">Namlik</span><span className="value">{weather.main.humidity}%</span></div>
              <div className="detail-item"><span className="label">Shamol</span><span className="value">{weather.wind?.speed ?? '—'} m/s</span></div>
              <div className="detail-item"><span className="label">Bosim</span><span className="value">{weather.main.pressure} hPa</span></div>
            </div>
          </section>
        )}

        {forecast.length > 0 && (
          <section className="forecast">
            <h2>Keyingi kunlar</h2>
            <div className="forecast-grid">
              {forecast.map((day) => (
                <article key={day.dt} className="forecast-card">
                  <p>{new Date(day.dt * 1000).toLocaleDateString('uz-UZ', { weekday: 'long', day: 'numeric', month: 'short' })}</p>
                  <span className="forecast-icon" aria-hidden="true">{weatherIcon(day.weather?.[0]?.description)}</span>
                  <strong>{Math.round(day.main.temp)}°C</strong>
                  <p>{day.weather?.[0]?.description}</p>
                </article>
              ))}
            </div>
          </section>
        )}

        {weather && (
          <div className="service-link-box">
            <Link className="service-link" to={`/service/${encodeURIComponent(city)}`}>Batafsil ob-havo ma’lumotlari <span aria-hidden="true">→</span></Link>
          </div>
        )}
      </div>
    </section>
  );
};

export default Home;
