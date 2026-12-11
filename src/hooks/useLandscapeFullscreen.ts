import { useCallback, useEffect, useState } from 'react';

type OrientationLockTarget = 'landscape' | 'landscape-primary' | 'any';

interface ScreenOrientationExtended {
  lock?: (orientation: OrientationLockTarget) => Promise<void>;
  unlock?: () => void;
}

interface FullscreenDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

interface FullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

export function useLandscapeFullscreen() {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [orientationNotice, setOrientationNotice] = useState<string | null>(null);

  const syncState = useCallback(() => {
    const doc = document as FullscreenDocument;
    const fsActive = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
    setIsFullscreen(fsActive);

    const portrait =
      window.innerHeight > window.innerWidth && window.innerWidth < 1024;
    setIsPortraitMobile(portrait);
    if (!portrait) {
      setOrientationNotice(null);
    }
  }, []);

  useEffect(() => {
    syncState();
    document.addEventListener('fullscreenchange', syncState);
    document.addEventListener('webkitfullscreenchange', syncState);
    window.addEventListener('resize', syncState);
    window.addEventListener('orientationchange', syncState);
    return () => {
      document.removeEventListener('fullscreenchange', syncState);
      document.removeEventListener('webkitfullscreenchange', syncState);
      window.removeEventListener('resize', syncState);
      window.removeEventListener('orientationchange', syncState);
    };
  }, [syncState]);

  useEffect(() => {
    if (!orientationNotice) return;
    const id = window.setTimeout(() => setOrientationNotice(null), 5000);
    return () => window.clearTimeout(id);
  }, [orientationNotice]);

  const enterLandscapeFullscreen = useCallback(async () => {
    const rootEl = document.documentElement as FullscreenElement;
    try {
      if (rootEl.requestFullscreen) {
        await rootEl.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
      } else if (rootEl.webkitRequestFullscreen) {
        await rootEl.webkitRequestFullscreen();
      }
    } catch {
      // Fullscreen may be blocked by user-agent policy or iframe sandbox
    }

    let locked = false;
    try {
      const orientation = screen.orientation as ScreenOrientationExtended | undefined;
      if (orientation?.lock) {
        await orientation.lock('landscape');
        locked = true;
      }
    } catch {
      locked = false;
    }

    syncState();
    if (
      !locked &&
      window.innerHeight > window.innerWidth &&
      window.innerWidth < 1024
    ) {
      setOrientationNotice(
        'Tela cheia ativada! Gire o aparelho para a horizontal (paisagem) para melhor jogabilidade.'
      );
    }
  }, [syncState]);

  const exitFullscreen = useCallback(async () => {
    try {
      const orientation = screen.orientation as ScreenOrientationExtended | undefined;
      orientation?.unlock?.();
    } catch {
      // Ignore unlock errors on unsupported browsers
    }

    const doc = document as FullscreenDocument;
    try {
      if (doc.exitFullscreen && doc.fullscreenElement) {
        await doc.exitFullscreen();
      } else if (doc.webkitExitFullscreen && doc.webkitFullscreenElement) {
        await doc.webkitExitFullscreen();
      }
    } catch {
      // Ignore exit fullscreen errors
    }

    setOrientationNotice(null);
    syncState();
  }, [syncState]);

  const toggleLandscapeFullscreen = useCallback(async () => {
    if (isFullscreen) {
      await exitFullscreen();
    } else {
      await enterLandscapeFullscreen();
    }
  }, [isFullscreen, enterLandscapeFullscreen, exitFullscreen]);

  return {
    isFullscreen,
    isPortraitMobile,
    orientationNotice,
    enterLandscapeFullscreen,
    exitFullscreen,
    toggleLandscapeFullscreen,
    dismissNotice: () => setOrientationNotice(null),
  };
}
