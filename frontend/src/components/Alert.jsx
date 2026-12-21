import { useEffect, useRef, useState } from 'react';

export default function Alert({ type = 'error', message, duration = 3000, onClose }) {
  const [visible, setVisible] = useState(Boolean(message));
  const [fading, setFading] = useState(false);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!message) {
      setVisible(false);
      setFading(false);
      return;
    }

    setVisible(true);
    setFading(false);

    if (!duration || duration <= 0) return;

    const fadeDelay = Math.max(0, duration - 250);
    const fadeTimer = setTimeout(() => {
      setFading(true);
    }, fadeDelay);

    const hideTimer = setTimeout(() => {
      setVisible(false);
      setFading(false);
      onCloseRef.current?.();
    }, duration);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, [message, duration]);

  if (!message || !visible) return null;

  const isSuccess = type === 'success';

  const handleDismiss = () => {
    setVisible(false);
    setFading(false);
    onCloseRef.current?.();
  };

  return (
    <div
      className={`ui-alert ${isSuccess ? 'ui-alert--success' : 'ui-alert--error'}${
        fading ? ' ui-alert--fading' : ''
      }`}
      role="alert"
    >
      {isSuccess ? (
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
      ) : (
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
      )}
      <span className="ui-alert-text">{message}</span>
      <button
        type="button"
        className="ui-alert-close"
        onClick={handleDismiss}
        aria-label="Đóng thông báo"
      >
        ×
      </button>
    </div>
  );
}
