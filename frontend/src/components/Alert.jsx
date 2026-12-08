export default function Alert({ type = 'error', message, variant = 'store' }) {
  if (!message) return null;

  const className =
    variant === 'auth'
      ? type === 'success'
        ? 'message-success'
        : 'message-error'
      : type === 'success'
      ? 'alert-success'
      : 'alert-error';

  return <div className={className}>{message}</div>;
}
