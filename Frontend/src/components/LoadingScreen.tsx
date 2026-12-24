import { LoaderCircle } from 'lucide-react';

interface LoadingScreenProps {
  message?: string;
  fullScreen?: boolean;
}

export function LoadingScreen({
  message = 'Loading ledger...',
  fullScreen = true,
}: LoadingScreenProps) {
  return (
    <div
      role="status"
      className={`flex w-full flex-col items-center justify-center gap-3 px-6 text-center text-muted ${fullScreen ? 'min-h-dvh bg-canvas' : 'py-16'}`}
    >
      <LoaderCircle aria-hidden="true" className="size-5 motion-safe:animate-spin" />
      <p className="text-sm">{message}</p>
    </div>
  );
}
