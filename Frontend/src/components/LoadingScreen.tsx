import { LedgerDoodle } from './LedgerDoodle';

interface LoadingScreenProps {
  message?: string;
  currency?: string;
  fullScreen?: boolean;
}

export function LoadingScreen({
  message = 'Loading ledger...',
  currency = 'USD',
  fullScreen = true,
}: LoadingScreenProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={
        fullScreen
          ? 'min-h-screen w-full flex flex-col items-center justify-center bg-[#FAFAFA] text-[#18181B] px-6'
          : 'w-full py-16 flex flex-col items-center justify-center text-[#18181B] px-6'
      }
    >
      <div className="flex flex-col items-center text-center max-w-xs w-full">
        <div className="mb-4 p-3 rounded-3xl border border-[#E4E4E7] bg-white animate-doodle-float">
          <LedgerDoodle currency={currency} className="w-28 h-28" />
        </div>
        <h2 className="text-base font-semibold text-[#18181B] tracking-tight">MoneyTracker</h2>
        <p className="text-xs text-[#71717A] mt-1 tabular-nums">{message}</p>
      </div>
    </div>
  );
}
