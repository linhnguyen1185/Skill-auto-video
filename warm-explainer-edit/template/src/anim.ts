import {Easing, interpolate, spring} from 'remotion';

export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
export const easeIn = Easing.bezier(0.7, 0, 0.84, 0);

/**
 * "Blur-in" - hiệu ứng chữ đặc trưng của phong cách này:
 * mờ 12px -> nét, trong suốt -> hiện, trượt lên 14px, scale 1.08 -> 1. ~9 frame.
 * exit: mờ + fade ~6 frame.
 */
export const blurInOut = (
  frame: number,
  inAt: number,
  outAt: number,
  inDur = 9,
  outDur = 6,
) => {
  const pIn = interpolate(frame, [inAt, inAt + inDur], [0, 1], {...clamp, easing: easeOut});
  const pOut = interpolate(frame, [outAt - outDur, outAt], [0, 1], {...clamp, easing: easeIn});
  const opacity = pIn * (1 - pOut);
  const blur = (1 - pIn) * 12 + pOut * 10;
  const y = (1 - pIn) * 14 - pOut * 6;
  const scale = 1 + (1 - pIn) * 0.08 + pOut * 0.03;
  return {
    opacity,
    filter: blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : undefined,
    transform: `translateY(${y.toFixed(2)}px) scale(${scale.toFixed(4)})`,
  };
};

/** Pop: scale từ 0.6 với spring nảy nhẹ (thẻ, chip, icon). */
export const pop = (frame: number, at: number, fps: number, damping = 13) => {
  const s = spring({frame: frame - at, fps, config: {damping, stiffness: 170, mass: 0.7}});
  return {
    opacity: interpolate(frame - at, [0, 5], [0, 1], clamp),
    transform: `scale(${(0.6 + 0.4 * s).toFixed(4)})`,
  };
};

/** Trượt vào từ một phía + blur. */
export const slideIn = (frame: number, at: number, dx: number, dy: number, dur = 12) => {
  const p = interpolate(frame, [at, at + dur], [0, 1], {...clamp, easing: easeOut});
  return {
    opacity: p,
    transform: `translate(${(dx * (1 - p)).toFixed(1)}px, ${(dy * (1 - p)).toFixed(1)}px)`,
    filter: p < 0.99 ? `blur(${((1 - p) * 10).toFixed(2)}px)` : undefined,
  };
};

export const fadeOut = (frame: number, outAt: number, dur = 6) =>
  1 - interpolate(frame, [outAt - dur, outAt], [0, 1], clamp);

/** Nhấp nhô nhẹ (float) cho thẻ B-roll. */
export const floatY = (frame: number, seed = 0, amp = 8) =>
  Math.sin((frame + seed * 37) / 22) * amp;
