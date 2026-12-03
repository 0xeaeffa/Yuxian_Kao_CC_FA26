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
      await strudel.initStrudel({
        // drum machine sample map (the same one strudel.cc uses).
        // sounds are named like "RolandTR909_bd" and picked with .bank()
        prebake: () =>
          strudel.samples(
            'https://raw.githubusercontent.com/felixroos/dough-samples/main/tidal-drum-machines.json',
          ),
      });
      return strudel;
    });
  }
  return strudelPromise;
}

// The amen break rhythm, played on drum-machine samples at 136 bpm.
// One cycle = one bar of 16 steps; <...> moves to the next bar each cycle,
// so the 4-bar phrase repeats every 4 cycles. `!2` = play that bar twice.
function makePattern(strudel: any) {
  const { stack, s } = strudel;
  return stack(
    // kick
    s(`<
      [bd ~ bd ~  ~ ~ ~ ~  ~ ~ bd bd  ~ ~ ~ ~]!2
      [bd ~ bd ~  ~ ~ ~ ~  ~ ~ bd ~   ~ ~ ~ ~]
      [~ ~ bd bd  ~ ~ ~ ~  ~ ~ bd ~   ~ ~ ~ ~]
    >`),
    // snare
    s(`<
      [~ ~ ~ ~  sd ~ ~ sd  ~ sd ~ ~  sd ~ ~ sd]!2
      [~ ~ ~ ~  sd ~ ~ sd  ~ sd ~ ~  ~ ~ sd ~]
      [~ sd ~ ~ sd ~ ~ sd  ~ sd ~ ~  ~ ~ sd ~]
    >`).gain(0.9),
    // ride on every 8th note
    s('rd*8').gain(0.4),
    // the crash in the last bar
    s(`<~!3 [~ ~ ~ ~  ~ ~ ~ ~  ~ ~ cr ~  ~ ~ ~ ~]>`).gain(0.6),
  )
    .bank('RolandTR909')
    .cpm(168 / 4);
}

// where each drum sits on the canvas (fraction of height) and how big it rings
const LANES: Record<string, { y: number; r: number }> = {
  bd: { y: 0.8, r: 90 },
  sd: { y: 0.55, r: 60 },
  rd: { y: 0.3, r: 18 },
  cr: { y: 0.15, r: 120 },
};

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

    const lane = LANES[hap.value.s];
    if (!lane) return;

    const { width, height } = sizeRef.current;
    // x = position of the hit inside the bar, like a step sequencer
    const barPos = Number(hap.whole?.begin ?? 0) % 1;
    const step = width / 16;
    pulsesRef.current.push({
      x: step / 2 + barPos * width,
      y: lane.y * height,
      r: lane.r,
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
