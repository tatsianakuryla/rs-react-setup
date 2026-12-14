import { useId } from 'react';
import type { Units } from '../types/weather.ts';

interface UnitsSelectorProps {
  value: Units;
  onChange: (units: Units) => void;
}

const OPTIONS: { value: Units; symbol: string; label: string }[] = [
  { value: 'metric', symbol: '°C', label: 'Celsius' },
  { value: 'imperial', symbol: '°F', label: 'Fahrenheit' },
];

/** Segmented °C / °F switch built on native radio buttons (keyboard and screen-reader support). */
export function UnitsSelector({ value, onChange }: UnitsSelectorProps) {
  const name = useId();

  return (
    <fieldset className="units">
      <legend className="visually-hidden">Units</legend>
      {OPTIONS.map((option) => (
        <label
          key={option.value}
          className={`units__option${option.value === value ? ' units__option--active' : ''}`}
        >
          <input
            className="visually-hidden"
            type="radio"
            name={name}
            value={option.value}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          <span aria-hidden="true">{option.symbol}</span>
          <span className="visually-hidden">{option.label}</span>
        </label>
      ))}
    </fieldset>
  );
}
