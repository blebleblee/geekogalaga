import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  fallbackAction?: () => void;
  fallbackLabel?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  fallbackAction,
  fallbackLabel = 'Install Mobile',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const btnClasses =
    'retro-btn-primary inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3.5 sm:py-2 font-mono text-[11px] sm:text-xs font-extrabold uppercase tracking-wider focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD700] whitespace-nowrap shrink-0 cursor-pointer';

  if (isInstalled) {
    if (!fallbackAction) return null;
    return (
      <button type="button" onClick={fallbackAction} className={btnClasses}>
        {fallbackLabel}
      </button>
    );
  }

  if (isInstallable) {
    return (
      <button type="button" onClick={() => void install()} className={btnClasses}>
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button type="button" onClick={() => setShowIOSGuide(true)} className={btnClasses}>
          <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
          Install iOS
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="retro-panel w-full max-w-sm p-6 text-[#E9F3EE]">
              <div className="flex items-start justify-between gap-4">
                <h3 id="ios-install-title" className="font-arcade text-xs leading-relaxed text-[#FFD700]">
                  Install on iPhone or iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close installation guide"
                  className="border border-[#2A4D44] bg-[#0B121D] p-1.5 text-[#9BB5AA] hover:border-[#30BA78] hover:text-[#E9F3EE] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#C2D6CD]">
                <li>1. Open this game in Safari on your iPhone or iPad.</li>
                <li>2. Tap the <strong className="text-[#E9F3EE]">Share</strong> button in the bottom toolbar.</li>
                <li>3. Scroll down and tap <strong className="text-[#E9F3EE]">Add to Home Screen</strong>.</li>
                <li>4. Launch <strong className="text-[#4ADE80]">GeekoGalaga</strong> offline anytime.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="retro-btn-primary mt-5 w-full py-2.5 font-mono text-xs font-extrabold uppercase tracking-wider cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  if (fallbackAction) {
    return (
      <button type="button" onClick={fallbackAction} className={btnClasses}>
        {fallbackLabel}
      </button>
    );
  }

  return null;
};
