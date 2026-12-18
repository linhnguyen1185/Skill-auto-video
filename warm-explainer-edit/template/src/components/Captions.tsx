import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {blurInOut} from '../anim';
import {C, FONT_SANS, FONT_SERIF, G, SHADOW_TEXT, SHADOW_TEXT_SOFT, glass, gradText} from '../theme';
import type {Caption, CaptionLine, LineStyle} from '../types';

const BASE: Record<LineStyle, React.CSSProperties> = {
  small: {fontFamily: FONT_SANS, fontWeight: 600, fontSize: 46, color: C.white, letterSpacing: '-0.01em'},
  accent: {fontFamily: FONT_SANS, fontWeight: 800, fontSize: 78, letterSpacing: '-0.025em', ...gradText(G.sansOnVideo)},
  serif: {fontFamily: FONT_SERIF, fontStyle: 'italic', fontWeight: 800, fontSize: 80, letterSpacing: '-0.005em', ...gradText(G.serifOnVideo)},
  serifBox: {fontFamily: FONT_SERIF, fontStyle: 'italic', fontWeight: 800, fontSize: 64, ...gradText(G.serifOnVideo)},
  cream: {fontFamily: FONT_SANS, fontWeight: 700, fontSize: 54, color: C.brownText, letterSpacing: '-0.02em'},
  creamSerif: {fontFamily: FONT_SERIF, fontStyle: 'italic', fontWeight: 800, fontSize: 82, ...gradText(G.serifOnCream)},
  creamPill: {fontFamily: FONT_SERIF, fontStyle: 'italic', fontWeight: 800, fontSize: 70, ...gradText(G.serifOnCream)},
  hero: {fontFamily: FONT_SANS, fontWeight: 900, fontSize: 190, letterSpacing: '-0.05em', lineHeight: 1},
};

const shadowFor = (s: LineStyle) =>
  s === 'cream' || s === 'creamSerif' || s === 'creamPill' ? undefined : s === 'small' ? SHADOW_TEXT_SOFT : SHADOW_TEXT;

/** Tách *từ* nhấn mạnh (màu cam) cho style cream */
const tokens = (text: string) =>
  text.split(/\s+/).filter(Boolean).map((w) => {
    const hl = /^\*.*\*$/.test(w);
    return {w: hl ? w.slice(1, -1) : w, hl};
  });

const Line: React.FC<{line: CaptionLine; inF: number; outF: number}> = ({line, inF, outF}) => {
  const frame = useCurrentFrame();
  const style = line.style ?? 'small';
  const base = {...BASE[style], ...(line.size ? {fontSize: line.size} : {})};
  const words = tokens(line.text);
  const stagger = line.perWord ? 4 : 2;

  if (style === 'hero') {
    const a = blurInOut(frame, inF, outF, 10, 6);
    const extrude = Array.from({length: 9}, (_, i) => `0 ${i + 1}px 0 ${i < 4 ? '#E9B497' : '#C98463'}`).join(',') +
      ', 0 18px 30px rgba(0,0,0,0.45)';
    return (
      <div style={{position: 'relative', ...a, lineHeight: 1}}>
        <div style={{...base, color: '#E9B497', textShadow: extrude, position: 'absolute', inset: 0}}>{line.text}</div>
        <div style={{...base, position: 'relative', ...gradText('linear-gradient(180deg,#FFFFFF 35%,#FFD8C2 100%)')}}>{line.text}</div>
      </div>
    );
  }

  const wordEls = words.map((t, i) => {
    const a = blurInOut(frame, inF + i * stagger, outF, line.perWord ? 8 : 9, 6);
    const hlStyle: React.CSSProperties = t.hl
      ? style === 'cream'
        ? {color: C.orange}
        : {fontFamily: FONT_SERIF, fontStyle: 'italic', fontWeight: 800, fontSize: Math.round(Number(base.fontSize) * 1.5), letterSpacing: '-0.01em', ...gradText(G.serifOnVideo)}
      : {};
    return (
      <span key={i} style={{display: 'inline-block', whiteSpace: 'pre', ...a}}>
        <span style={{...base, ...hlStyle}}>{t.w}</span>
        {i < words.length - 1 ? <span style={{...base, color: 'transparent'}}> </span> : null}
      </span>
    );
  });

  if (style === 'serifBox' || style === 'creamPill') {
    const a = blurInOut(frame, inF, outF, 9, 6);
    const box: React.CSSProperties =
      style === 'serifBox'
        ? {...glass(14), padding: '6px 26px 12px'}
        : {
            background: 'linear-gradient(180deg,#FFFDFB 0%,#FBEBDF 100%)',
            borderRadius: 16,
            padding: '8px 34px 16px',
            border: '2px solid rgba(240,170,130,0.55)',
            boxShadow: '0 14px 30px rgba(170,90,50,0.22), inset 0 -4px 10px rgba(240,160,120,0.18)',
          };
    return (
      <div style={{...a, transform: `${a.transform} rotate(${line.rotate ?? 0}deg)`}}>
        <div style={{...box, filter: style === 'serifBox' ? undefined : undefined}}>
          <span style={{...base}}>{line.text}</span>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        filter: shadowFor(style),
        lineHeight: 1.12,
        transform: line.rotate ? `rotate(${line.rotate}deg)` : undefined,
      }}
    >
      {wordEls}
    </div>
  );
};

export const CaptionBlock: React.FC<{cap: Caption}> = ({cap}) => {
  const {fps, width, height} = useVideoConfig();
  const startF = Math.round(cap.start * fps);
  const endF = Math.round(cap.end * fps);
  const align = cap.align ?? 'center';
  const x = cap.x ?? 0.5;
  const y = cap.y ?? 0.64;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div
        style={{
          position: 'absolute',
          top: y * height,
          left: align === 'left' ? x * width : align === 'right' ? undefined : 0,
          right: align === 'right' ? (1 - x) * width : align === 'center' ? 0 : undefined,
          transform: `translateY(-${Math.round(((cap.lines[0].size ?? (BASE[cap.lines[0].style ?? 'small'].fontSize as number)) * 1.12) / 2)}px)${align === 'center' ? ` translateX(${(x - 0.5) * width}px)` : ''}`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: align === 'center' ? 'center' : align === 'left' ? 'flex-start' : 'flex-end',
          gap: 4,
          textAlign: align,
          padding: '0 60px',
        }}
      >
        {cap.lines.map((l, i) => (
          <Line key={i} line={l} inF={Math.round((l.at ?? cap.start) * fps)} outF={endF} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

export const Captions: React.FC<{captions: Caption[]}> = ({captions}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  return (
    <>
      {captions
        .filter((c) => t >= c.start - 0.05 && t <= c.end + 0.05)
        .map((c, i) => (
          <CaptionBlock key={`${c.start}-${i}`} cap={c} />
        ))}
    </>
  );
};
