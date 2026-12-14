interface LoadingIndicatorProps {
  title: string;
  description?: string;
  variant?: 'block' | 'inline';
}

/** <output> has the implicit "status" role, so screen readers announce the loading text. */
export function LoadingIndicator({ title, description, variant = 'block' }: LoadingIndicatorProps) {
  return (
    <output className={`loading loading--${variant}`}>
      <span className="loading__spinner" aria-hidden="true" />
      <span className="loading__title">{title}</span>
      {description && <span className="loading__description">{description}</span>}
    </output>
  );
}
