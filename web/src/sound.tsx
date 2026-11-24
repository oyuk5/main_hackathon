/**
 * An optional alert sound, off by default: a soft two-note chime when the number of portals that
 * need a person goes up, so an operator with the tab in the background still hears it. It is
 * synthesised with Web Audio, so there is no file to load. The choice is remembered per browser.
 */
import { useEffect, useRef, useState } from "react";
import { t } from "./i18n";

const KEY = "wt.sound";

function readOn(): boolean {
  try {
    return localStorage.getItem(KEY) === "on";
  } catch {
    return false; // private window: sound stays off, which is the default anyway
  }
}

let ctx: AudioContext | null = null;

function chime() {
  ctx ??= new AudioContext();
  const now = ctx.currentTime;
  // A falling fourth (E5 to B4): reads as "attention", not as an error buzzer.
  [659.25, 493.88].forEach((hz, i) => {
    const osc = ctx!.createOscillator();
    const gain = ctx!.createGain();
    osc.type = "sine";
    osc.frequency.value = hz;
    const start = now + i * 0.16;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.12, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.5);
    osc.connect(gain).connect(ctx!.destination);
    osc.start(start);
    osc.stop(start + 0.55);
  });
}

/** Plays the chime when `count` rises while sound is on. The first value only sets the baseline. */
export function useAlertSound(count: number | null, on: boolean) {
  const last = useRef<number | null>(null);
  useEffect(() => {
    if (count === null) return;
    if (on && last.current !== null && count > last.current) chime();
    last.current = count;
  }, [count, on]);
}

export function useSoundChoice(): [boolean, () => void] {
  const [on, setOn] = useState(readOn);
  const toggle = () => {
    const next = !on;
    setOn(next);
    if (next) chime(); // the click is the user gesture browsers need to allow audio, and a preview
    try {
      if (next) localStorage.setItem(KEY, "on");
      else localStorage.removeItem(KEY);
    } catch {
      /* private window: the choice lasts until reload */
    }
  };
  return [on, toggle];
}

export function SoundSwitch({ on, toggle }: { on: boolean; toggle: () => void }) {
  const label = on ? t("sound.on") : t("sound.off");
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      aria-label={label}
      title={label}
      className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[4px] border transition-colors ${
        on ? "border-docker/40 bg-docker/10 text-docker" : "border-hairline text-slate hover:text-ink"
      }`}
    >
      <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 10.5V7a4 4 0 0 1 8 0v3.5l1.2 1.5H2.8Z" />
        <path d="M6.6 13.8a1.5 1.5 0 0 0 2.8 0" />
        {!on && <path d="M2 2l12 12" />}
      </svg>
    </button>
  );
}
