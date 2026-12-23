import { CheckCircle2 } from 'lucide-react';

export function Notice({ message, error = false }: { message: string; error?: boolean }) {
  return (
    <div className={`notice ${error ? 'notice-error' : ''}`} role={error ? 'alert' : 'status'}>
      {!error && <CheckCircle2 size={17} />}
      <span>{message}</span>
    </div>
  );
}
