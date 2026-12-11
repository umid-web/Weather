import './About.scss';

const About = () => (
  <section className="about-page">
    <div className="container">
      <h1 className="about-title">Ob-havo, aniq va qulay</h1>
      <p className="about-description">
        WeatherPro orqali dunyoning turli shaharlaridagi joriy ob-havo va yaqin
        kunlar prognozini tez toping. Ma'lumotlar OpenWeather xizmatidan olinadi.
      </p>

      <section className="tech-box" aria-labelledby="tech-title">
        <h2 className="tech-title" id="tech-title">Loyiha texnologiyalari</h2>
        <ul>
          <li>React</li>
          <li>SCSS</li>
          <li>OpenWeather API</li>
        </ul>
      </section>

      <section className="api-info" aria-labelledby="api-title">
        <h2 className="api-title" id="api-title">Ma'lumot manbasi</h2>
        <p className="api-description">
          Joriy ob-havo va prognozlar <span>OpenWeather API</span> orqali taqdim etiladi.
        </p>
      </section>

      <section className="author-box" aria-labelledby="author-title">
        <h2 className="author-title" id="author-title">Loyiha muallifi</h2>
        <p className="author-description">
          Loyiha Umidjon Tojimatov tomonidan o'rganish va tajriba uchun ishlab chiqilgan.
        </p>
        <a className="author-email" href="mailto:umidjontojimatov1@gmail.com">
          umidjontojimatov1@gmail.com
        </a>
      </section>
    </div>
  </section>
);

export default About;
