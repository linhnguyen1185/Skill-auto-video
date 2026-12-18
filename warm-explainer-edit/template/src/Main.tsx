import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useVideoConfig} from 'remotion';
import {Captions} from './components/Captions';
import {Elements} from './components/Elements';
import {Scenes} from './components/Scenes';
import type {Sfx, Timeline} from './types';

const src = (f: string) => (/^https?:/.test(f) ? f : staticFile(f));

/** SFX tự động theo loại cảnh và element */
export const autoSfx = (tl: Timeline): Sfx[] => {
  if (tl.autoSfx === false) return [];
  const out: Sfx[] = [];
  tl.scenes.slice(1).forEach((s) => out.push({t: s.start - 0.12, file: 'sfx/whoosh.wav', volume: 0.55}));
  tl.captions.forEach((c) => {
    const hasBig = c.lines.some((l) => l.style && l.style !== 'small' && l.style !== 'cream');
    c.lines.forEach((l) => {
      if (l.style && l.style !== 'small' && l.style !== 'cream') out.push({t: l.at ?? c.start, file: 'sfx/pop.wav', volume: 0.35});
    });
    if (!hasBig) out.push({t: c.start, file: 'sfx/tick.wav', volume: 0.18});
  });
  tl.elements.forEach((e) => {
    out.push({t: e.start, file: e.type === 'carousel' || e.type === 'floatCards' ? 'sfx/swoosh_soft.wav' : 'sfx/pop.wav', volume: 0.4});
    if (e.type === 'statCard' && e.switchAt) out.push({t: e.switchAt, file: 'sfx/ding.wav', volume: 0.5});
    if (e.type === 'counter') out.push({t: e.countAt ?? e.start + 0.33, file: 'sfx/riser.wav', volume: 0.4});
    if (e.type === 'followCard') out.push({t: e.clickAt ?? e.start + 0.6, file: 'sfx/click.wav', volume: 0.6});
    if (e.type === 'commentCard') out.push({t: e.typeAt ?? e.start + 0.66, file: 'sfx/typing.wav', volume: 0.4});
    if (e.type === 'glassList') (e.items ?? []).forEach((it: any) => it.strikeAt && out.push({t: it.strikeAt, file: 'sfx/scratch.wav', volume: 0.35}));
    if (e.type === 'checklist') (e.items ?? []).forEach((it: any) => it.checkAt && out.push({t: it.checkAt, file: 'sfx/tick.wav', volume: 0.4}));
  });
  // khử trùng lặp: 2 sfx cùng loại cách nhau < 0.15s
  out.sort((a, b) => a.t - b.t);
  return out.filter((s, i) => !out.slice(0, i).some((p) => p.file === s.file && Math.abs(p.t - s.t) < 0.15));
};

export const Main: React.FC<Timeline> = (tl) => {
  const {fps, durationInFrames} = useVideoConfig();
  const sfx = [...autoSfx(tl), ...(tl.sfx ?? [])];
  const music = tl.music;
  const sv = tl.sfxVolume ?? 1;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Scenes tl={tl} />
      <Elements elements={tl.elements} />
      <Captions captions={tl.captions} />

      {/* Giọng nói: lấy từ video nguồn */}
      <Audio src={src(tl.source)} volume={tl.voiceVolume ?? 1} />

      {/* Nhạc nền: nhỏ dưới giọng (~ -20dB), có điểm "cắt nhạc" để nhấn */}
      {music?.file ? (
        <Audio
          src={src(music.file)}
          loop
          volume={(f) => {
            const t = f / fps;
            let v = music.volume ?? 0.12;
            for (const [a, b] of music.cuts ?? []) {
              if (t >= a - 0.05 && t <= b) v *= interpolate(t, [a - 0.05, a], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
            }
            const fadeEnd = interpolate(f, [durationInFrames - fps, durationInFrames], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
            return v * fadeEnd;
          }}
        />
      ) : null}

      {sfx.map((s, i) => (
        <Sequence key={i} from={Math.max(0, Math.round(s.t * fps))} durationInFrames={fps * 3} name={`sfx ${s.file}`}>
          <Audio src={src(s.file)} volume={(s.volume ?? 0.5) * sv} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
