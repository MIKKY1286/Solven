import { useState } from 'react';
import { Download, Share, PlusSquare, CheckCircle2, Smartphone } from 'lucide-react';
import { usePwaInstall } from '../../hooks/usePwaInstall';
import Modal from '../modals/Modal';
import Button from './Button';

export default function InstallAppButton({ variant = 'outline', showFallbackHelp = false, className = '' }) {
  const { canNativeInstall, isInstalled, isIos, promptInstall } = usePwaInstall();
  const [guideOpen, setGuideOpen] = useState(false);

  if (isInstalled) {
    if (!showFallbackHelp) return null;
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#C7CEFC] ${className}`}
      >
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> App Installed
      </span>
    );
  }

  if (!canNativeInstall && !isIos && !showFallbackHelp) {
    return null;
  }

  const handleClick = async () => {
    if (canNativeInstall) {
      await promptInstall();
    } else {
      setGuideOpen(true);
    }
  };

  const styles =
    variant === 'light'
      ? 'border border-white/20 bg-white/10 text-white hover:bg-white/20'
      : variant === 'compact'
      ? 'border border-[#E1E5FA] bg-white text-[#2B44CC] hover:bg-[#F6F7FF]'
      : 'border border-[#DCE0FA] bg-[#ECEFFF] text-[#2B44CC] hover:bg-[#DFE4FE]';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${styles} ${className}`}
      >
        <Download className="h-3.5 w-3.5" />
        Install SOLVENN App
      </button>

      <Modal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        title="Install SOLVENN on Your Device"
        subtitle="Use SOLVENN like a native app with instant lock-screen notifications."
        size="sm"
      >
        {isIos ? (
          <div className="space-y-4 text-sm text-[#3B4266]">
            <div className="flex items-start gap-3 rounded-xl border border-[#E1E5FA] bg-[#F6F7FF] p-3.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2B44CC] text-white">
                <Share className="h-4 w-4" />
              </div>
              <div>
                <p className="font-bold text-[#18246A]">1. Tap the Share button</p>
                <p className="mt-0.5 text-xs text-[#6B7299]">
                  Tap the Share icon at the bottom (or top) of Safari.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-[#E1E5FA] bg-[#F6F7FF] p-3.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F05A1F] text-white">
                <PlusSquare className="h-4 w-4" />
              </div>
              <div>
                <p className="font-bold text-[#18246A]">2. Tap &ldquo;Add to Home Screen&rdquo;</p>
                <p className="mt-0.5 text-xs text-[#6B7299]">
                  Confirm by tapping <strong>Add</strong>. Open SOLVENN from your home screen and enable lock-screen alerts in the notification bell.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3 text-sm text-[#3B4266]">
            <div className="flex items-start gap-3 rounded-xl border border-[#E1E5FA] bg-[#F6F7FF] p-4">
              <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-[#2B44CC]" />
              <div className="space-y-1.5 text-xs leading-relaxed text-[#3B4266]">
                <p className="font-bold text-[#18246A]">Install via your browser menu:</p>
                <p>
                  • <strong>Chrome / Edge (Desktop):</strong> Click the <strong>Install icon</strong> in the right side of the address bar, or open menu <strong>⋮ → Cast, save, and share → Install page as app</strong>.
                </p>
                <p>
                  • <strong>Android (Chrome / Edge):</strong> Tap menu <strong>⋮ → Add to Home screen → Install</strong>.
                </p>
              </div>
            </div>
          </div>
        )}
        <div className="mt-5 flex justify-end">
          <Button size="sm" variant="navy" onClick={() => setGuideOpen(false)}>
            Got it
          </Button>
        </div>
      </Modal>
    </>
  );
}
