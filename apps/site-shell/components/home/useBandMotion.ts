import { useEffect, useReducer, useSyncExternalStore } from 'react';

const REST_MS = 7000;
const ERASE_MS = 28;
const PAUSE_AFTER_ERASING_MS = 450;
const PAUSE_BEFORE_TYPING_MS = 360;
/** Uneven, so that it looks typed. */
const TYPE_MS = [50, 84, 62, 76, 55, 90, 68];

const LESS_MOTION = '(prefers-reduced-motion: reduce)';

function subscribe(onChange: () => void): () => void {
  const query = window.matchMedia(LESS_MOTION);
  query.addEventListener('change', onChange);
  return () => {
    query.removeEventListener('change', onChange);
  };
}

/** What the visitor's device asks for, or `unknown` until the page's script runs. */
export const useMotionWish = (): 'full' | 'less' | 'unknown' =>
  useSyncExternalStore(
    subscribe,
    () => (window.matchMedia(LESS_MOTION).matches ? 'less' : 'full'),
    () => 'unknown',
  );

interface State {
  index: number;
  /** `null` while the words stand still. */
  phase: 'erase' | 'type' | null;
  /** How many letters show while they don't. */
  letters: number;
  /** It has typed at least once, so the caret has been seen. */
  hasTyped: boolean;
}

type Action = { type: 'start' | 'step' } | { type: 'pick'; index: number };

/**
 * Moves the band to its next tab every few seconds: wipes the words, changes
 * the color, types the next ones. `lengths` has the letters of each tab's words.
 */
export function useBandMotion(lengths: readonly number[], startAt: number, isMoving: boolean, isHeld: boolean) {
  const [state, dispatch] = useReducer(
    (current: State, action: Action): State => {
      const length = lengths[current.index] ?? 0;
      if (action.type === 'pick') return { ...current, index: action.index, phase: null };
      if (action.type === 'start') return { ...current, phase: 'erase', letters: length, hasTyped: true };
      if (current.phase === 'erase') {
        return current.letters > 0
          ? { ...current, letters: current.letters - 1 }
          : { ...current, phase: 'type', index: (current.index + 1) % lengths.length };
      }
      return current.letters < length ? { ...current, letters: current.letters + 1 } : { ...current, phase: null };
    },
    { index: startAt, phase: null, letters: 0, hasTyped: false },
  );
  const { index, phase, letters } = state;

  useEffect(() => {
    if (!isMoving || isHeld || phase !== null) return;
    const timer = setInterval(() => {
      // In a background tab it waits, and starts afresh when the visitor is back.
      if (!document.hidden) dispatch({ type: 'start' });
    }, REST_MS);
    return () => {
      clearInterval(timer);
    };
  }, [isMoving, isHeld, phase, index]);

  // A step that has begun is finished even if the band is then held.
  useEffect(() => {
    if (!isMoving || phase === null) return;
    const wait =
      phase === 'erase'
        ? letters > 0
          ? ERASE_MS
          : PAUSE_AFTER_ERASING_MS
        : letters === 0
          ? PAUSE_BEFORE_TYPING_MS
          : (TYPE_MS[letters % TYPE_MS.length] ?? ERASE_MS);
    const timer = setTimeout(() => {
      dispatch({ type: 'step' });
    }, wait);
    return () => {
      clearTimeout(timer);
    };
  }, [isMoving, phase, letters, index]);

  return {
    index,
    /** `null` for all of them. */
    lettersShown: isMoving && phase !== null ? letters : null,
    hasTyped: state.hasTyped,
    pick: (next: number) => {
      dispatch({ type: 'pick', index: next });
    },
  };
}
