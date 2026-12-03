import { useLayoutEffect, useRef } from 'preact/hooks';
import p5 from 'p5';
import { Fish } from './sketchW6';
import { repoName } from '../../utils';

const audioPath = `/${repoName}/faaah.mp3`;

import { getDocumentRem } from '../../utils';
const rem = getDocumentRem();
function getWidth(p: p5) {
  if (p.windowWidth < 640) {
    // 4.2rem might be the sidebar i don't think i like this sidebar anymore
    // 2.4rem is the px of the parent
    return p.windowWidth - rem * (4.2 + 2.4);
  }
  return Math.min(p.windowWidth - rem * 16, 640);
}
function getHeight(p: p5) {
  // 6.4rem is the page title height (top bar height)
  const w = getWidth(p);
  return w * 0.75;
}

function isOverlap(
  x: number,
  y: number,
  pt: p5.Vector, // the endpoint i thonk
  minDist: number,
): boolean {
  const dx = x - pt.x;
  const dy = y - pt.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  return dist < minDist;
}

export const Sketch11 = () => {
  const canvasRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const instance = new p5((p: p5) => {
      const bgcolor = '#f0f0f0';
      const greyscaleThreshold = 80;

      let width = getWidth(p);
      let height = getHeight(p);

      let video: p5.Element;
      let handPose;
      let hands: any[] = [];

      let isPointer = false;
      let pointerPos = p.createVector(0, 0);

      let fish: Fish;
      let fishPos = p.createVector(width / 2, height / 2);
      let fishSpd = p.createVector(1, 1);
      let fishRot = 0;
      let fishLerp = 0.12;

      let audio;
      let isPlay = false;
      let playPos: p5.Vector;
      let playFrameCount = 0;
      const playBuffer = 30 * 2.5; // 30 fps

      let g: p5.Graphics;

      p.setup = async () => {
        p.createCanvas(width, height);
        p.frameRate(30);

        // @types/p5 is outdated and does not support the flipped flag
        // as any bypasses typescript's check for flipped
        video = p.createCapture('video', { flipped: true } as any);
        video.hide();

        handPose = await ml5.handPose({ flipped: true });
        handPose.detectStart(video, (results: []) => {
          hands = results;
        });

        // audio = await p.loadSound(audioPath);

        fish = new Fish(p, 100, 1, 0.025, 1, 0, p.color(10), p.color(10));
        g = p.createGraphics(width, height);
      };

      p.draw = () => {
        p.background(bgcolor);

        g.image(video, 0, 0, width, height);
        g.loadPixels();

        let px = g.pixels;
        for (let i = 0; i < px.length; i += 4) {
          let grey = (px[i] + px[i + 1] + px[i + 2]) / 3;
          let value = 145;
          if (grey > greyscaleThreshold) value = 248;

          for (let j = 0; j < 3; j++) {
            g.pixels[i + j] = value;
          }
        }
        g.updatePixels();
        p.image(g, 0, 0, width, height);

        // play audio (alleged)
        if (playFrameCount > playBuffer) {
          playFrameCount = 0;
          isPlay = false;
        }
        let overlap = isOverlap(fishPos.x, fishPos.y, pointerPos, 10);
        if (overlap && playFrameCount == 0) {
          isPlay = true;
          playPos = new p5.Vector(pointerPos.x, pointerPos.y);
        }

        if (isPlay) {
          p.strokeWeight(p.map(playFrameCount, 0, playBuffer, 10, 0.5));
          p.stroke(p.map(playFrameCount, 0, playBuffer, 0, 255));
          p.noFill();
          p.circle(
            playPos.x,
            playPos.y,
            p.map(playFrameCount, 0, playBuffer, 10, 200),
          );
          playFrameCount++;
        }

        // handtracking
        if (hands.length < 1) {
          isPointer = false;
        }
        for (let i = 0; i < hands.length; i++) {
          if (i > 0) break; // just one hand pls

          let hand = hands[i];
          for (let j = 0; j < hand.keypoints.length; j++) {
            let keypoint = hand.keypoints[j];

            let xScale = width / (video.elt as HTMLVideoElement).videoWidth;
            let yScale = height / (video.elt as HTMLVideoElement).videoHeight;

            if (j == 8) {
              p.fill(10);
              p.noStroke();
              p.circle(keypoint.x * xScale, keypoint.y * yScale, 8);

              isPointer = true;
              pointerPos.set(keypoint.x * xScale, keypoint.y * yScale);
            }
          }
        }

        // guy.update(isPointer, pointerPos, width, height);
        const padding = 100;
        if (fishPos.x > width - padding || fishPos.x < padding) {
          fishSpd.mult(-1, 1);
        }
        if (fishPos.y > height - padding || fishPos.y < padding) {
          fishSpd.mult(1, -1);
        }

        let x, y;
        if (isPointer) {
          x = p.lerp(fishPos.x, pointerPos.x, fishLerp);
          y = p.lerp(fishPos.y, pointerPos.y, fishLerp);
        } else {
          x = fishPos.x += fishSpd.x;
          y = fishPos.y += fishSpd.y;
        }
        fishPos.set(x, y);

        let dx = fishPos.x - pointerPos.x;
        let dy = fishPos.y - pointerPos.y;
        let rot = Math.atan2(dy, dx) - Math.PI / 2;
        fishRot = p.lerp(fishRot, rot, fishLerp);

        p.push();
        p.translate(fishPos.x, fishPos.y);
        p.rotate(fishRot);
        fish.swim(p.frameCount);
        p.pop();
      };

      p.windowResized = () => {
        width = getWidth(p);
        height = getHeight(p);
        p.resizeCanvas(width, height);
        g.remove();
        g = p.createGraphics(width, height);
        p.background(bgcolor);
      };
    }, canvasRef.current!);
    return () => instance.remove();
  }, []);

  return <div ref={canvasRef} style={{ padding: 0 }} />;
};
