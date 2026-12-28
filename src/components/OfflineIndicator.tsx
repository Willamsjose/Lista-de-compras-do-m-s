import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-[58px] left-1/2 -translate-x-1/2 z-40 px-3.5 py-2 rounded-xl bg-[#9E6E08] text-white text-xs font-semibold shadow-md flex items-center gap-2 whitespace-nowrap"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Sem internet — exibindo dados em cache</span>
    </div>
  );
}
