import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import p5 from 'p5';

import { getDocumentRem } from '../../utils';
const rem = getDocumentRem();
function getWidth(p: p5) {
  if (p.windowWidth < 640) {
    return p.windowWidth - rem * (4.2 + 2.4);
  }
  return Math.min(p.windowWidth - rem * 16, 640);
}
function getHeight(p: p5) {
  return getWidth(p) * 0.75;
}

// Strudel is big, so it is only downloaded when this sketch mounts.
// initStrudel() sets up one global audio engine, so it should only run once
// per page load, even if the component mounts again.
let strudelPromise: Promise<any> | null = null;
function loadStrudel() {
  if (!strudelPromise) {
    strudelPromise = import('@strudel/web').then(async (strudel) => {
      await strudel.initStrudel();
      return strudel;
    });
  }
  return strudelPromise;
}

// The pattern that plays. Uses built-in synth sounds, so no samples are fetched.
function makePattern(strudel: any) {
  return strudel
    .note('<c3 a2 f2 g2>, <[c4 e4 g4 b4] [a3 c4 e4 g4] [f3 a3 c4 e4] [g3 b3 d4 f4]>*2')
    .s('triangle')
    .lpf(1600)
    .room(0.4);
}

interface Pulse {
  x: number;
  y: number;
  r: number;
  life: number;
}

export const Sketch10 = () => {
  const canvasRef = useRef<HTMLDivElement>(null);
  const strudelRef = useRef<any>(null);
  const pulsesRef = useRef<Pulse[]>([]);
  const sizeRef = useRef({ width: 0, height: 0 });
  const [status, setStatus] = useState<'idle' | 'loading' | 'playing'>('idle');

  // Called by Strudel for every note it schedules. Different Strudel versions
  // pass the arguments in a different order, so find the "hap" (note event)
  // by its shape instead of by position.
  const onNote = (...args: any[]) => {
    const hap = args.find((a) => a && typeof a === 'object' && 'value' in a);
    if (!hap) return;

    const strudel = strudelRef.current;
    const n = hap.value.note;
    const midi =
      typeof n === 'number' ? n : (strudel?.noteToMidi?.(n) ?? 60);

    const { width, height } = sizeRef.current;
    // low notes on the left, high notes on the right
    const x = ((midi - 40) / (76 - 40)) * width;
    pulsesRef.current.push({
      x: Math.min(Math.max(x, 0), width),
      y: height / 2 + (Math.random() - 0.5) * height * 0.4,
      r: midi < 52 ? 80 : 30,
      life: 1,
    });
  };

  const start = async () => {
    setStatus('loading');
    const strudel = await loadStrudel();
    strudelRef.current = strudel;
    // false = keep Strudel's own audio output as well as calling onNote
    makePattern(strudel).onTrigger(onNote, false).play();
    setStatus('playing');
  };

  const stop = () => {
    strudelRef.current?.hush();
    setStatus('idle');
  };

  useLayoutEffect(() => {
    const instance = new p5((p: p5) => {
      const bgcolor = '#f0f0f0';
      let width = getWidth(p);
      let height = getHeight(p);

      p.setup = () => {
        p.createCanvas(width, height);
        sizeRef.current = { width, height };
      };

      p.draw = () => {
        p.background(bgcolor);
        p.noFill();
        p.stroke(48);

        const pulses = pulsesRef.current;
        for (const pulse of pulses) {
          p.strokeWeight(1 + pulse.life * 2);
          p.stroke(48, 255 * pulse.life);
          p.circle(pulse.x, pulse.y, pulse.r * (2 - pulse.life));
          pulse.life -= 0.02;
        }
        pulsesRef.current = pulses.filter((pulse) => pulse.life > 0);
      };

      p.windowResized = () => {
        width = getWidth(p);
        height = getHeight(p);
        p.resizeCanvas(width, height);
        sizeRef.current = { width, height };
      };
    }, canvasRef.current!);

    return () => {
      // stop the music when leaving the page
      strudelRef.current?.hush();
      instance.remove();
    };
  }, []);

  return (
    <div style={{ display: 'grid', gap: '0.8rem', placeItems: 'center' }}>
      <div ref={canvasRef} style={{ padding: 0 }} />
      <button
        onClick={status === 'playing' ? stop : start}
        disabled={status === 'loading'}
      >
        {status === 'playing' ? 'stop' : status === 'loading' ? 'loading…' : 'play'}
      </button>
    </div>
  );
};
