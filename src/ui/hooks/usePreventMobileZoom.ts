import { useEffect } from 'react';

/**
 * Completely blocks mobile pinch-zoom, Safari gesture-zoom & browser zoom in capture phase.
 */
export function usePreventMobileZoom(): void {
  useEffect(() => {
    const preventPinch = (e: TouchEvent) => {
      const scaled = (e as TouchEvent & { scale?: number }).scale;
      if (e.touches.length > 1 || (scaled !== undefined && scaled !== 1)) {
        e.preventDefault();
      }
    };
    const preventDblClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      e.preventDefault();
    };
    const preventGesture = (e: Event) => {
      e.preventDefault();
    };
    const preventCtrlWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) e.preventDefault();
    };
    const preventZoomKeys = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && ['+', '-', '=', '_', '0'].includes(e.key)) {
        e.preventDefault();
      }
    };

    const capOpts: AddEventListenerOptions = { passive: false, capture: true };
    window.addEventListener('touchstart', preventPinch, capOpts);
    window.addEventListener('touchmove', preventPinch, capOpts);
    window.addEventListener('dblclick', preventDblClick, capOpts);
    window.addEventListener('gesturestart', preventGesture, capOpts);
    window.addEventListener('gesturechange', preventGesture, capOpts);
    window.addEventListener('gestureend', preventGesture, capOpts);
    window.addEventListener('wheel', preventCtrlWheel, capOpts);
    window.addEventListener('keydown', preventZoomKeys, capOpts);

    return () => {
      window.removeEventListener('touchstart', preventPinch, capOpts);
      window.removeEventListener('touchmove', preventPinch, capOpts);
      window.removeEventListener('dblclick', preventDblClick, capOpts);
      window.removeEventListener('gesturestart', preventGesture, capOpts);
      window.removeEventListener('gesturechange', preventGesture, capOpts);
      window.removeEventListener('gestureend', preventGesture, capOpts);
      window.removeEventListener('wheel', preventCtrlWheel, capOpts);
      window.removeEventListener('keydown', preventZoomKeys, capOpts);
    };
  }, []);
}
