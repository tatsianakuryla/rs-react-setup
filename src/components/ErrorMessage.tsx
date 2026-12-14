import { AlertIcon, NoConnectionIcon } from './icons.tsx';

interface ErrorMessageProps {
  title: string;
  description?: string;
  icon?: 'alert' | 'offline';
  variant?: 'block' | 'inline';
  onRetry?: () => void;
}

export function ErrorMessage({
  title,
  description,
  icon = 'alert',
  variant = 'block',
  onRetry,
}: ErrorMessageProps) {
  const Icon = icon === 'offline' ? NoConnectionIcon : AlertIcon;

  return (
    <div className={`error error--${variant}`} role="alert">
      <p className="error__title">
        <Icon />
        {title}
      </p>
      {description && <p className="error__description">{description}</p>}
      {onRetry && (
        <button className="button button--retry" type="button" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
