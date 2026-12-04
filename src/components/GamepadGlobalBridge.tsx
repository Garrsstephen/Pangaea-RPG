import { useEffect, useRef } from 'react';
import {
  GamepadDirection,
  GP_BUTTON,
  createGamepadInputEdgeState,
  getActiveGamepads,
  pollGamepadEdges,
} from '../utils/gamepad';

interface GamepadGlobalBridgeProps {
  isInCombat: boolean;
  isOverworldFree: boolean;
  onOverworldInteract?: () => void;
  onOpenMenu?: () => void;
  onOpenSkills?: () => void;
  onOpenAtlas?: () => void;
  onOpenOptions?: () => void;
  onZoomDelta?: (delta: number) => void;
}

function getTopInteractiveContainer(): HTMLElement {
  const dialogs = Array.from(
    document.querySelectorAll<HTMLElement>('[role="dialog"], [aria-modal="true"]')
  ).filter((el) => {
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  });
  if (dialogs.length > 0) {
    return dialogs[dialogs.length - 1];
  }
  return document.body;
}

function getFocusableControls(container: HTMLElement): HTMLElement[] {
  const candidates = Array.from(
    container.querySelectorAll<HTMLElement>(
      'button:not(:disabled), [role="button"]:not([aria-disabled="true"]), a[href], select:not(:disabled), input:not(:disabled):not([type="hidden"])'
    )
  );
  return candidates.filter((el) => {
    if (el.tabIndex < 0) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none') {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width >= 4 && rect.height >= 4;
  });
}

function findNextSpatialElement(
  elements: HTMLElement[],
  current: HTMLElement | null,
  dir: GamepadDirection
): HTMLElement | null {
  if (elements.length === 0) return null;
  if (!current || !elements.includes(current)) {
    return elements[0];
  }

  const curRect = current.getBoundingClientRect();
  const cx = curRect.left + curRect.width / 2;
  const cy = curRect.top + curRect.height / 2;

  let bestEl: HTMLElement | null = null;
  let bestScore = Infinity;

  for (const el of elements) {
    if (el === current) continue;
    const r = el.getBoundingClientRect();
    const ex = r.left + r.width / 2;
    const ey = r.top + r.height / 2;
    const dx = ex - cx;
    const dy = ey - cy;

    let primary = 0;
    let secondary = 0;
    if (dir === 'right') {
      if (dx <= 6) continue;
      primary = dx;
      secondary = Math.abs(dy);
    } else if (dir === 'left') {
      if (dx >= -6) continue;
      primary = -dx;
      secondary = Math.abs(dy);
    } else if (dir === 'down') {
      if (dy <= 6) continue;
      primary = dy;
      secondary = Math.abs(dx);
    } else if (dir === 'up') {
      if (dy >= -6) continue;
      primary = -dy;
      secondary = Math.abs(dx);
    }

    const score = primary + secondary * 2.25;
    if (score < bestScore) {
      bestScore = score;
      bestEl = el;
    }
  }

  if (bestEl) return bestEl;

  // Fallback linear wrap when reaching edge
  const curIdx = elements.indexOf(current);
  if (dir === 'right' || dir === 'down') {
    return elements[(curIdx + 1) % elements.length];
  }
  return elements[(curIdx - 1 + elements.length) % elements.length];
}

export function GamepadGlobalBridge({
  isInCombat,
  isOverworldFree,
  onOverworldInteract,
  onOpenMenu,
  onOpenSkills,
  onOpenAtlas,
  onOpenOptions,
  onZoomDelta,
}: GamepadGlobalBridgeProps) {
  const focusedElRef = useRef<HTMLElement | null>(null);
  const propsRef = useRef({
    isInCombat,
    isOverworldFree,
    onOverworldInteract,
    onOpenMenu,
    onOpenSkills,
    onOpenAtlas,
    onOpenOptions,
    onZoomDelta,
  });

  propsRef.current = {
    isInCombat,
    isOverworldFree,
    onOverworldInteract,
    onOpenMenu,
    onOpenSkills,
    onOpenAtlas,
    onOpenOptions,
    onZoomDelta,
  };

  useEffect(() => {
    const clearFocusRing = () => {
      if (focusedElRef.current) {
        focusedElRef.current.classList.remove('gamepad-focus-ring');
        focusedElRef.current = null;
      }
    };

    const setFocusedElement = (el: HTMLElement | null) => {
      if (focusedElRef.current && focusedElRef.current !== el) {
        focusedElRef.current.classList.remove('gamepad-focus-ring');
      }
      focusedElRef.current = el;
      if (el) {
        el.classList.add('gamepad-focus-ring');
        el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    };

    const edgeState = createGamepadInputEdgeState();
    let rafId = 0;

    const tick = (nowMs: number) => {
      const s = propsRef.current;
      const pads = getActiveGamepads();
      const gp = pads[0];

      if (!gp) {
        clearFocusRing();
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      // Yield when CombatArena is active without a top-level overlay like Chronicle Log
      const logModalOpen = Boolean(
        document.querySelector('[aria-label="Chronicle & Battle Log Overlay"]')
      );
      if (s.isInCombat && !logModalOpen) {
        clearFocusRing();
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const { justPressed, directionTriggered } = pollGamepadEdges(gp, edgeState, nowMs);

      if (s.isOverworldFree) {
        clearFocusRing();
        if (justPressed.has(GP_BUTTON.A)) {
          s.onOverworldInteract?.();
        } else if (justPressed.has(GP_BUTTON.X)) {
          s.onOpenMenu?.();
        } else if (justPressed.has(GP_BUTTON.Y)) {
          s.onOpenSkills?.();
        } else if (justPressed.has(GP_BUTTON.SELECT)) {
          s.onOpenAtlas?.();
        } else if (justPressed.has(GP_BUTTON.START)) {
          s.onOpenOptions?.();
        } else if (justPressed.has(GP_BUTTON.LB)) {
          s.onZoomDelta?.(-0.25);
        } else if (justPressed.has(GP_BUTTON.RB)) {
          s.onZoomDelta?.(0.25);
        }
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      // Generic UI / Menu / Title / CharacterSelect / Modal spatial focus navigation
      const container = getTopInteractiveContainer();
      const focusables = getFocusableControls(container);

      if (
        focusedElRef.current &&
        (!document.contains(focusedElRef.current) ||
          !container.contains(focusedElRef.current) ||
          (focusedElRef.current as HTMLButtonElement).disabled)
      ) {
        setFocusedElement(null);
      }

      if (directionTriggered) {
        const nextEl = findNextSpatialElement(focusables, focusedElRef.current, directionTriggered);
        if (nextEl) {
          setFocusedElement(nextEl);
        }
      }

      if (justPressed.has(GP_BUTTON.A) || justPressed.has(GP_BUTTON.START)) {
        const target =
          focusedElRef.current && focusables.includes(focusedElRef.current)
            ? focusedElRef.current
            : focusables[0] ?? null;
        if (target) {
          setFocusedElement(target);
          if (target instanceof HTMLInputElement && target.type === 'text') {
            target.focus();
          } else {
            target.click();
          }
        }
      } else if (justPressed.has(GP_BUTTON.B)) {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        const closeBtn = focusables.find((el) => {
          const label = (el.getAttribute('aria-label') || el.textContent || '').toLowerCase();
          return (
            label.includes('close') ||
            label.includes('back to menu') ||
            label === 'back' ||
            label === 'cancel'
          );
        });
        if (closeBtn && document.contains(closeBtn)) {
          closeBtn.click();
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      clearFocusRing();
    };
  }, []);

  return null;
}
