import { WeatherIcon } from './WeatherIcon.tsx';

export function Header() {
  return (
    <header className="header">
      <div className="header__brand">
        <span className="header__logo">
          <WeatherIcon kind="partly-cloudy" size={30} />
        </span>
        <div>
          <p className="header__title">Weather.</p>
          <p className="header__tagline">Your world, at a glance.</p>
        </div>
      </div>
      <p className="header__note">Weather dashboard</p>
    </header>
  );
}
