import { ErrorTrigger } from './ErrorTrigger.tsx';

export function Footer() {
  return (
    <footer className="footer">
      <p>Weather Dashboard · RS School</p>
      <ErrorTrigger />
    </footer>
  );
}
