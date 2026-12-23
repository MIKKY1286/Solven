import { useCallback, useEffect, useState } from 'react';

let deferredPromptEvent = null;
const listeners = new Set();

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPromptEvent = e;
    notifyListeners();
  });

  window.addEventListener('appinstalled', () => {
    deferredPromptEvent = null;
    notifyListeners();
  });
}

function checkIsStandalone() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    window.navigator.standalone === true
  );
}

function checkIsIos() {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  return /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
}

export function usePwaInstall() {
  const [, setTick] = useState(0);
  const [isInstalled, setIsInstalled] = useState(checkIsStandalone);
  const isIos = checkIsIos();

  useEffect(() => {
    const sync = () => {
      setIsInstalled(checkIsStandalone());
      setTick((t) => t + 1);
    };
    listeners.add(sync);

    const media = window.matchMedia?.('(display-mode: standalone)');
    media?.addEventListener?.('change', sync);

    return () => {
      listeners.delete(sync);
      media?.removeEventListener?.('change', sync);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!deferredPromptEvent) return { outcome: 'unavailable' };
    deferredPromptEvent.prompt();
    const choice = await deferredPromptEvent.userChoice;
    if (choice.outcome === 'accepted') {
      deferredPromptEvent = null;
      setIsInstalled(true);
      notifyListeners();
    }
    return choice;
  }, []);

  return {
    canNativeInstall: Boolean(deferredPromptEvent) && !isInstalled,
    canInstall: (Boolean(deferredPromptEvent) || isIos) && !isInstalled,
    isInstalled,
    isIos,
    promptInstall,
  };
}
