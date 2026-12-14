import type { WeatherIconKind } from '../utils/weatherCodes.ts';

interface WeatherIconProps {
  kind: WeatherIconKind;
  size?: number;
  className?: string;
}

const SUN = '#ffc548';
const SUN_RAY = '#f5b33b';
const CLOUD = '#dfe7f3';
const CLOUD_EDGE = '#c3d0e2';
const RAIN = '#7c9fd9';
const SNOW = '#9fb7dc';

function Sun({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  const rays = [0, 45, 90, 135, 180, 225, 270, 315];
  return (
    <g>
      {rays.map((angle) => {
        const rad = (angle * Math.PI) / 180;
        return (
          <line
            key={angle}
            x1={cx + Math.cos(rad) * (r + 3)}
            y1={cy + Math.sin(rad) * (r + 3)}
            x2={cx + Math.cos(rad) * (r + 7)}
            y2={cy + Math.sin(rad) * (r + 7)}
            stroke={SUN_RAY}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        );
      })}
      <circle cx={cx} cy={cy} r={r} fill={SUN} />
    </g>
  );
}

function Cloud({ y = 0 }: { y?: number }) {
  return (
    <path
      transform={`translate(0 ${y})`}
      d="M16 50h30a9 9 0 0 0 1-18 13 13 0 0 0-25-3 10.5 10.5 0 0 0-6 21z"
      fill={CLOUD}
      stroke={CLOUD_EDGE}
      strokeWidth="1.5"
    />
  );
}

function Drops({ count, length }: { count: number; length: number }) {
  return (
    <g stroke={RAIN} strokeWidth="2.5" strokeLinecap="round">
      {Array.from({ length: count }, (_, index) => {
        const x = 22 + index * 8;
        return <line key={x} x1={x} y1={48} x2={x - 2} y2={48 + length} />;
      })}
    </g>
  );
}

/** Weather illustration chosen by WMO code. Decorative: the text next to it says the same. */
export function WeatherIcon({ kind, size = 48, className }: WeatherIconProps) {
  let content;
  switch (kind) {
    case 'clear':
      content = <Sun cx={32} cy={32} r={12} />;
      break;
    case 'partly-cloudy':
      content = (
        <>
          <Sun cx={40} cy={22} r={10} />
          <Cloud y={4} />
        </>
      );
      break;
    case 'cloudy':
      content = <Cloud />;
      break;
    case 'fog':
      content = (
        <>
          <Cloud y={-8} />
          <g stroke={CLOUD_EDGE} strokeWidth="2.5" strokeLinecap="round">
            <line x1="14" y1="50" x2="50" y2="50" />
            <line x1="20" y1="56" x2="44" y2="56" />
          </g>
        </>
      );
      break;
    case 'drizzle':
      content = (
        <>
          <Cloud y={-6} />
          <Drops count={3} length={5} />
        </>
      );
      break;
    case 'rain':
      content = (
        <>
          <Cloud y={-6} />
          <Drops count={4} length={9} />
        </>
      );
      break;
    case 'snow':
      content = (
        <>
          <Cloud y={-6} />
          <g fill={SNOW}>
            <circle cx="22" cy="52" r="2.2" />
            <circle cx="32" cy="56" r="2.2" />
            <circle cx="42" cy="52" r="2.2" />
          </g>
        </>
      );
      break;
    case 'thunderstorm':
      content = (
        <>
          <Cloud y={-6} />
          <path d="M33 44l-6 10h6l-3 8 9-12h-6l3-6z" fill={SUN} />
        </>
      );
      break;
    default:
      content = <Cloud />;
  }

  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      {content}
    </svg>
  );
}
