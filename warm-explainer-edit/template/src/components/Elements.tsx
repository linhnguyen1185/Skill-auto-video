import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {blurInOut, clamp, easeOut, fadeOut, floatY, pop, slideIn} from '../anim';
import {C, FONT_SANS, FONT_SERIF, G, SHADOW_TEXT, glass, gradText} from '../theme';
import type {Element} from '../types';

const src = (f: string) => (/^https?:/.test(f) ? f : staticFile(f));
type P = {el: Element; dur: number}; // frame local: 0 = el.start
const useT = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return {f, fps, s: (sec: number) => Math.round(sec * fps)};
};
/** giây tuyệt đối -> frame local của element */
const rel = (el: Element, sec: number | undefined, fps: number, def = 0) => (sec == null ? def : Math.round((sec - el.start) * fps));

const Thumb: React.FC<{file?: string; style?: React.CSSProperties; radius?: number; border?: number}> = ({file, style, radius = 14, border = 5}) => (
  <div style={{borderRadius: radius, overflow: 'hidden', border: `${border}px solid rgba(255,255,255,0.92)`, boxShadow: '0 18px 40px rgba(0,0,0,0.35)', background: 'linear-gradient(160deg,#6b4a3a,#2a1a12)', ...style}}>
    {!file ? null : /\.(mp4|mov|webm|m4v)$/i.test(file) ? (
      <OffthreadVideo src={src(file)} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />
    ) : (
      <Img src={src(file)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
    )}
  </div>
);

/* 1. floatCards — 2 thẻ video nghiêng bay 2 bên khuôn mặt (hook 0.5s–4.5s) */
const FloatCards: React.FC<P> = ({el, dur}) => {
  const {f} = useT();
  const imgs: string[] = el.images ?? [];
  const o = fadeOut(f, dur, 6);
  const cards = [
    {x: 20, y: 540, w: 300, h: 420, r: -7, from: -380, img: imgs[0], stack: imgs[2]},
    {x: 780, y: 520, w: 280, h: 400, r: 6, from: 380, img: imgs[1], stack: imgs[3]},
  ];
  return (
    <AbsoluteFill style={{opacity: o}}>
      {cards.map((c, i) => {
        const a = slideIn(f, i * 3, c.from, 0, 14);
        return (
          <div key={i} style={{position: 'absolute', left: c.x, top: c.y + floatY(f, i, 10), width: c.w, height: c.h, ...a, transform: `${a.transform} rotate(${c.r}deg)`}}>
            {c.stack ? <Thumb file={c.stack} style={{position: 'absolute', inset: 0, transform: `rotate(${i ? 6 : -6}deg) translate(${i ? 18 : -18}px, -10px)`, opacity: 0.9}} /> : null}
            <Thumb file={c.img} style={{position: 'absolute', inset: 0}} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/* 2. statCard — thẻ cam số lớn trên nền nâu, đổi giá trị có burst chấm + sparkle */
const StatCard: React.FC<P> = ({el, dur}) => {
  const {f, fps} = useT();
  const values: string[] = el.values ?? ['0', '20'];
  const sw = rel(el, el.switchAt, fps, Math.round(dur / 2));
  const idx = f >= sw ? values.length - 1 : 0;
  const k = f >= sw ? interpolate(f, [sw, sw + 10], [1.18, 1], {...clamp, easing: easeOut}) : 1;
  const burst = f >= sw ? interpolate(f, [sw, sw + 18], [0, 1], clamp) : 0;
  const o = fadeOut(f, dur);
  return (
    <AbsoluteFill style={{alignItems: 'center', opacity: o}}>
      <div style={{position: 'absolute', top: 400, width: '100%', textAlign: 'center', ...blurInOut(f, 0, dur + 99)}}>
        <span style={{fontFamily: FONT_SANS, fontWeight: 700, fontSize: 50, color: '#fff', letterSpacing: '-0.02em', filter: SHADOW_TEXT}}>{el.label}</span>
      </div>
      {/* vòng chấm halftone */}
      <div style={{position: 'absolute', top: 960, left: 540, width: 1000, height: 1000, transform: `translate(-50%,-50%) scale(${0.85 + burst * 0.2})`, opacity: 0.25 + burst * 0.5 - (burst > 0.8 ? (burst - 0.8) * 1.5 : 0), backgroundImage: 'radial-gradient(circle, rgba(255,190,150,0.9) 3px, transparent 3.6px)', backgroundSize: '22px 22px', maskImage: 'radial-gradient(circle, black 25%, transparent 62%)', WebkitMaskImage: 'radial-gradient(circle, black 25%, transparent 62%)'}} />
      <div style={{position: 'absolute', top: 960, left: 540, width: 620, height: 620, transform: 'translate(-50%,-50%)', borderRadius: '50%', border: '2px solid rgba(255,200,170,0.25)'}} />
      <div style={{position: 'absolute', top: 750, ...pop(f, 2, fps)}}>
        <div style={{transform: `scale(${k})`, width: 680, height: 260, borderRadius: 14, background: `linear-gradient(180deg, ${C.terracotta} 0%, ${C.terracottaDeep} 100%)`, border: '3px solid rgba(255,205,180,0.75)', boxShadow: `0 0 ${40 + burst * 60}px rgba(255,140,90,${0.35 + burst * 0.3}), inset 0 2px 0 rgba(255,255,255,0.35)`, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative'}}>
          <span key={idx} style={{fontFamily: FONT_SANS, fontWeight: 900, fontSize: 170, letterSpacing: '-0.05em', ...gradText(G.onCard), filter: 'drop-shadow(0 6px 10px rgba(90,30,10,0.45))', ...(f >= sw ? blurInOut(f, sw, dur + 99, 7) : {})}}>{values[idx]}</span>
          {f >= sw ? <div style={{position: 'absolute', right: -16, top: -16, fontSize: 44, color: '#FFE9DC', transform: `scale(${burst}) rotate(${burst * 90}deg)`}}>✦</div> : null}
        </div>
      </div>
      {/* biểu tượng dưới thẻ */}
      {f >= sw ? (
        <div style={{position: 'absolute', top: 1090, width: 170, height: 170, borderRadius: '50%', border: '2px solid rgba(255,200,170,0.4)', background: 'radial-gradient(circle, rgba(230,120,80,0.35), transparent 70%)', display: 'flex', alignItems: 'center', justifyContent: 'center', ...pop(f, sw + 3, fps)}}>
          <span style={{fontSize: 110, color: '#E88A5E', lineHeight: 1}}>{el.icon ?? '✦'}</span>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/* 3. folderTree — sơ đồ thư mục trên nền kem */
const Folder: React.FC<{label: string; sub?: string; at: number; subAt?: number; size?: number}> = ({label, sub, at, subAt, size = 130}) => {
  const {f, fps} = useT();
  return (
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, ...pop(f, at, fps)}}>
      <svg width={size} height={size * 0.78} viewBox="0 0 100 78">
        <path d="M4 10 Q4 4 10 4 H38 L46 12 H90 Q96 12 96 18 V70 Q96 76 90 76 H10 Q4 76 4 70 Z" fill="#5A321C" />
        <path d="M4 22 H96 V70 Q96 76 90 76 H10 Q4 76 4 70 Z" fill="#6E4024" />
        <rect x="4" y="22" width="92" height="3" fill="rgba(255,255,255,0.12)" />
      </svg>
      <div style={{background: 'linear-gradient(180deg,#FFF6EF,#F7DCC9)', borderRadius: 8, padding: '4px 14px', boxShadow: '0 6px 14px rgba(170,90,50,0.22)', fontFamily: FONT_SANS, fontWeight: 700, fontSize: 36, color: C.orangeDeep, letterSpacing: '-0.02em'}}>{label}</div>
      {sub ? <div style={{fontFamily: FONT_SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: 44, ...gradText(G.serifOnCream), ...blurInOut(f, subAt ?? at + 6, 99999)}}>{sub}</div> : null}
    </div>
  );
};
const FolderTree: React.FC<P> = ({el, dur}) => {
  const {f, fps} = useT();
  const kids: {name: string; sub?: string; at?: number; subAt?: number}[] = el.children ?? [];
  const lineP = interpolate(f, [8, 20], [0, 1], clamp);
  return (
    <AbsoluteFill style={{opacity: fadeOut(f, dur)}}>
      <div style={{position: 'absolute', left: 70, top: 200, fontFamily: FONT_SANS, fontWeight: 600, fontSize: 36, color: C.brownText, ...blurInOut(f, 0, 99999)}}>{el.step}</div>
      <div style={{position: 'absolute', right: 80, top: 196, fontFamily: FONT_SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: 38, ...gradText(G.serifOnCream), ...blurInOut(f, 4, 99999)}}>{el.note}</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 160, display: 'flex', justifyContent: 'center'}}>
        <Folder label={el.root} at={0} size={150} />
      </div>
      <svg style={{position: 'absolute', left: 0, top: 0}} width={1080} height={1920}>
        <path d={`M540 360 V400 M205 400 H875 M205 400 V450 M540 400 V450 M875 400 V450`} stroke={C.orange} strokeWidth={4} fill="none" strokeDasharray={1400} strokeDashoffset={1400 * (1 - lineP)} />
      </svg>
      <div style={{position: 'absolute', left: 0, right: 0, top: 450, display: 'flex', justifyContent: 'space-around', padding: '0 50px'}}>
        {kids.map((k, i) => (
          <Folder key={i} label={k.name} sub={k.sub} at={rel(el, k.at, fps, 12 + i * 8)} subAt={k.subAt != null ? rel(el, k.subAt, fps) : undefined} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

/* 4. glassList — danh sách hộp kính trên cùng, có gạch ngang (myth busting) */
const GlassList: React.FC<P> = ({el, dur}) => {
  const {f, fps} = useT();
  const items: {text: string; at?: number; strikeAt?: number; strike?: boolean}[] = el.items ?? [];
  return (
    <AbsoluteFill style={{opacity: fadeOut(f, dur)}}>
      {items.map((it, i) => {
        const at = rel(el, it.at, fps, i * 12);
        const st = it.strikeAt != null ? rel(el, it.strikeAt, fps) : it.strike ? at + 12 : null;
        const sp = st == null ? 0 : interpolate(f, [st, st + 8], [0, 1], {...clamp, easing: easeOut});
        const dim = st == null ? 1 : 1 - sp * 0.35;
        return (
          <div key={i} style={{position: 'absolute', left: 48, top: (el.y ?? 172) + i * 132, width: 950, height: 112, ...glass(14), display: 'flex', alignItems: 'center', padding: '0 34px', ...slideIn(f, at, -60, 0, 10)}}>
            <span style={{position: 'relative', fontFamily: FONT_SANS, fontWeight: 800, fontSize: 54, letterSpacing: '-0.02em', ...gradText(G.sansOnVideo), opacity: dim}}>
              {it.text}
            </span>
            <div style={{position: 'absolute', left: 34, top: '52%', height: 5, borderRadius: 3, background: C.strike, width: `${sp * 82}%`, boxShadow: '0 0 8px rgba(224,85,90,0.6)'}} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/* 5. progress — thanh tiến độ kính */
const Progress: React.FC<P> = ({el, dur}) => {
  const {f} = useT();
  const v = el.value ?? 60;
  const p = interpolate(f, [8, 30], [0, v / 100], {...clamp, easing: easeOut});
  return (
    <AbsoluteFill style={{opacity: fadeOut(f, dur)}}>
      <div style={{position: 'absolute', left: 118, top: el.y ?? 282, width: 820, height: 170, ...glass(16), padding: '26px 34px', ...slideIn(f, 0, 0, -30, 10)}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <span style={{fontFamily: FONT_SANS, fontWeight: 600, fontSize: 38, color: '#fff'}}>{el.label}</span>
          <span style={{fontFamily: FONT_SANS, fontWeight: 900, fontSize: 60, ...gradText(G.sansOnVideo)}}>{Math.round(p * 100)}%</span>
        </div>
        <div style={{marginTop: 18, height: 16, width: '62%', borderRadius: 8, background: 'rgba(255,255,255,0.15)'}}>
          <div style={{height: '100%', width: `${(p / (v / 100)) * 100}%`, borderRadius: 8, background: 'linear-gradient(90deg,#F4A06B,#E8743E)', boxShadow: '0 0 14px rgba(240,140,80,0.7)'}} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* 6. chips — chuỗi chip có mũi tên */
const Chips: React.FC<P> = ({el, dur}) => {
  const {f, fps} = useT();
  const items: {text: string; at?: number}[] = el.items ?? [];
  return (
    <AbsoluteFill style={{opacity: fadeOut(f, dur)}}>
      {items.map((it, i) => {
        const at = rel(el, it.at, fps, i * 14);
        const x = (el.x ?? 80) + i * 120 + (i ? 100 : 0);
        const y = (el.y ?? 1060) + i * 110;
        return (
          <React.Fragment key={i}>
            {i > 0 ? (
              <div style={{position: 'absolute', left: x - 110, top: y + 14, ...slideIn(f, at - 3, -30, 0, 8)}}>
                <svg width="90" height="44" viewBox="0 0 90 44"><path d="M4 22 H78 M60 6 L80 22 L60 38" stroke="#F4A27C" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </div>
            ) : null}
            <div style={{position: 'absolute', left: x, top: y, ...glass(14), background: 'rgba(110,60,35,0.5)', padding: '10px 26px', ...pop(f, at, fps)}}>
              <span style={{fontFamily: FONT_SANS, fontWeight: 800, fontSize: i === 1 ? 56 : 44, letterSpacing: '-0.02em', ...gradText(G.sansOnVideo)}}>{it.text}</span>
            </div>
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};

/* 7. counter — số đếm lớn trên nền kem với vòng chấm halftone */
const Counter: React.FC<P> = ({el, dur}) => {
  const {f, fps} = useT();
  const from = el.from ?? 0;
  const to = el.to ?? 100;
  const v = Math.round(interpolate(f, [rel(el, el.countAt, fps, 10), rel(el, el.countAt, fps, 10) + (el.countFrames ?? 20)], [from, to], {...clamp, easing: easeOut}));
  const ring = interpolate(f, [0, 20], [0.7, 1], {...clamp, easing: easeOut});
  return (
    <AbsoluteFill style={{opacity: fadeOut(f, dur), alignItems: 'center'}}>
      <div style={{position: 'absolute', top: 900, left: 540, width: 1100, height: 1100, transform: `translate(-50%,-50%) scale(${ring})`, backgroundImage: 'radial-gradient(circle, rgba(240,140,100,0.75) 3.2px, transparent 3.8px)', backgroundSize: '24px 24px', maskImage: 'radial-gradient(circle, transparent 24%, black 32%, black 46%, transparent 62%)', WebkitMaskImage: 'radial-gradient(circle, transparent 24%, black 32%, black 46%, transparent 62%)'}} />
      <div style={{position: 'absolute', top: 900, left: 540, width: 560, height: 560, transform: 'translate(-50%,-50%)', borderRadius: '50%', border: '2px solid rgba(220,140,110,0.35)'}} />
      <div style={{position: 'absolute', top: 1180, left: 820, width: 300, height: 300, borderRadius: '50%', background: 'rgba(245,150,130,0.45)', filter: 'blur(50px)'}} />
      <div style={{position: 'absolute', top: 690, width: '100%', textAlign: 'center', ...blurInOut(f, 0, 99999)}}>
        <span style={{fontFamily: FONT_SANS, fontWeight: 700, fontSize: 52, color: C.brownText, letterSpacing: '-0.02em'}}>{el.label}</span>
      </div>
      <div style={{position: 'absolute', top: 770, width: '100%', textAlign: 'center', ...blurInOut(f, rel(el, el.countAt, fps, 10) - 4, 99999)}}>
        <span style={{fontFamily: FONT_SANS, fontWeight: 900, fontSize: 210, letterSpacing: '-0.05em', ...gradText(G.numberOnCream), filter: 'drop-shadow(0 8px 14px rgba(180,90,40,0.25))'}}>
          {v}
          {el.suffix ?? '%'}
        </span>
      </div>
    </AbsoluteFill>
  );
};

/* 8. checklist — hộp kính có tick */
const Checklist: React.FC<P> = ({el, dur}) => {
  const {f, fps} = useT();
  const items: {text: string; checkAt?: number}[] = el.items ?? [];
  return (
    <AbsoluteFill style={{opacity: fadeOut(f, dur)}}>
      <div style={{position: 'absolute', left: 50, top: el.y ?? 300, width: 820, ...glass(16), padding: '26px 34px', ...slideIn(f, 0, -50, 0, 10), rotate: '-2deg'}}>
        <div style={{fontFamily: FONT_SANS, fontWeight: 800, fontSize: 40, color: '#fff', marginBottom: 12}}>{el.title}</div>
        {items.map((it, i) => {
          const ck = rel(el, it.checkAt, fps, 20 + i * 12);
          const p = interpolate(f, [ck, ck + 6], [0, 1], clamp);
          return (
            <div key={i} style={{display: 'flex', alignItems: 'center', gap: 16, margin: '8px 0'}}>
              <div style={{width: 36, height: 36, borderRadius: 18, border: '3px solid #F2A57E', background: p > 0 ? `rgba(240,140,90,${p})` : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${1 + Math.sin(p * Math.PI) * 0.25})`}}>
                {p > 0.5 ? <span style={{color: '#fff', fontSize: 24, fontWeight: 900}}>✓</span> : null}
              </div>
              <span style={{fontFamily: FONT_SANS, fontWeight: 600, fontSize: 38, color: '#fff'}}>{it.text}</span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* 9. vsCards — so sánh 2 thẻ cam */
const VsCards: React.FC<P> = ({el, dur}) => {
  const {f, fps} = useT();
  const L = el.left ?? {}, R = el.right ?? {};
  const rAt = rel(el, el.rightAt, fps, 25);
  const card = (d: any, hi: boolean) => (
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22}}>
      <div style={{width: hi ? 430 : 380, height: hi ? 380 : 340, borderRadius: 14, background: `linear-gradient(180deg, ${C.terracotta}, ${C.terracottaDeep})`, border: hi ? '4px solid rgba(255,215,190,0.85)' : '2px solid rgba(255,190,160,0.4)', boxShadow: hi ? '0 0 70px rgba(255,140,90,0.55)' : '0 10px 30px rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: hi ? 1 : f > rAt ? 0.8 : 1}}>
        <span style={{fontFamily: FONT_SANS, fontWeight: 900, fontSize: hi ? 92 : 78, letterSpacing: '-0.04em', ...gradText(G.onCard), filter: 'drop-shadow(0 4px 8px rgba(90,30,10,0.4))'}}>{d.big}</span>
      </div>
      <div style={{fontFamily: FONT_SANS, fontWeight: 700, fontSize: 30, letterSpacing: '0.12em', color: 'rgba(255,215,195,0.8)'}}>{d.label}</div>
      <div style={{fontFamily: FONT_SANS, fontWeight: 600, fontSize: 32, color: '#fff', marginTop: -12}}>{d.sub}</div>
    </div>
  );
  return (
    <AbsoluteFill style={{opacity: fadeOut(f, dur), alignItems: 'center'}}>
      <div style={{position: 'absolute', top: el.y ?? 560, display: 'flex', alignItems: 'flex-start', gap: 40}}>
        <div style={{...slideIn(f, 0, f < rAt ? 270 : 0, 0, 12), transform: `translateX(${interpolate(f, [rAt, rAt + 12], [230, 0], {...clamp, easing: easeOut})}px)`}}>{card(L, false)}</div>
        {f >= rAt ? <div style={{alignSelf: 'flex-start', marginTop: 430, fontFamily: FONT_SERIF, fontStyle: 'italic', fontWeight: 800, fontSize: 48, color: '#F4B596', ...blurInOut(f, rAt + 6, 99999)}}>vs</div> : null}
        {f >= rAt ? <div style={{...pop(f, rAt, fps)}}>{card(R, true)}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

/* 10. quote — trích dẫn lớn trên nền nâu */
const Quote: React.FC<P> = ({el, dur}) => {
  const {f, fps} = useT();
  const lines: {text: string; at?: number}[] = el.lines ?? [];
  return (
    <AbsoluteFill style={{opacity: fadeOut(f, dur)}}>
      <div style={{position: 'absolute', left: 150, top: 380, fontFamily: FONT_SERIF, fontWeight: 900, fontSize: 230, color: 'rgba(255,200,170,0.55)', lineHeight: 1, ...blurInOut(f, 0, 99999)}}>“</div>
      <div style={{position: 'absolute', top: 540, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10}}>
        {lines.map((l, i) => (
          <div key={i} style={{...blurInOut(f, rel(el, l.at, fps, i * 12), 99999), filter: SHADOW_TEXT}}>
            {l.text.split(/(\*[^*]+\*|_[^_]+_)/).filter(Boolean).map((part, j) => {
              const serif = /^\*.*\*$/.test(part);
              const sans = /^_.*_$/.test(part);
              const t = serif || sans ? part.slice(1, -1) : part;
              return (
                <span key={j} style={serif ? {fontFamily: FONT_SERIF, fontStyle: 'italic', fontWeight: 800, fontSize: 150, ...gradText(G.serifOnVideo)} : sans ? {fontFamily: FONT_SANS, fontWeight: 800, fontSize: 112, ...gradText(G.sansOnVideo)} : {fontFamily: FONT_SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: 92, ...gradText(G.serifOnVideo)}}>
                  {t}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/* 11. commentCard — ô bình luận gõ chữ + thẻ tài liệu (CTA) */
const CommentCard: React.FC<P> = ({el, dur}) => {
  const {f, fps} = useT();
  const typeAt = rel(el, el.typeAt, fps, 20);
  const typed: string = el.typed ?? 'Cho mình xin tài liệu';
  const n = Math.max(0, Math.min(typed.length, Math.floor((f - typeAt) / 2)));
  return (
    <AbsoluteFill style={{opacity: fadeOut(f, dur)}}>
      <div style={{position: 'absolute', left: 90, top: 340, width: 900, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18, ...slideIn(f, 6, 0, -30, 10)}}>
        <div style={{width: '100%', height: 80, ...glass(40), display: 'flex', alignItems: 'center', padding: '0 14px', gap: 18}}>
          <div style={{width: 52, height: 52, borderRadius: 26, background: '#E8875E', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 28}}>●</div>
          <span style={{flex: 1, fontFamily: FONT_SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: 44, color: n ? '#FFE3D1' : 'rgba(255,255,255,0.4)'}}>{n ? typed.slice(0, n) : el.placeholder ?? 'Thêm bình luận...'}</span>
          <div style={{width: 52, height: 52, borderRadius: 26, background: '#E8875E', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30, fontWeight: 900}}>↑</div>
        </div>
        <span style={{fontFamily: FONT_SANS, fontWeight: 700, fontSize: 40, color: '#fff'}}>{el.caption}</span>
      </div>
      <div style={{position: 'absolute', left: 230, top: 640, width: 620, height: 600, borderRadius: 14, background: `linear-gradient(180deg, ${C.terracotta}, ${C.terracottaDeep})`, border: '3px solid rgba(255,210,185,0.8)', boxShadow: '0 0 80px rgba(255,140,90,0.5)', padding: 34, ...pop(f, 0, fps)}}>
        <div style={{fontFamily: FONT_SANS, fontWeight: 800, fontSize: 40, color: '#fff'}}>{el.cardTitle}</div>
        <div style={{fontFamily: 'monospace', fontSize: 22, color: 'rgba(255,230,215,0.8)', margin: '10px 0 30px'}}>{el.cardSub ?? ''}</div>
        {[0.9, 0.75, 0.85, 0.6, 0.8, 0.7, 0.88, 0.5].map((w, i) => (
          <div key={i} style={{height: 12, width: `${w * 100}%`, borderRadius: 6, background: 'rgba(255,225,205,0.55)', margin: '20px 0', transformOrigin: 'left', transform: `scaleX(${interpolate(f, [8 + i * 2, 18 + i * 2], [0, 1], clamp)})`}} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

/* 12. followCard — thẻ kính kênh + nút Follow -> Đã follow + con trỏ */
const FollowCard: React.FC<P> = ({el, dur}) => {
  const {f, fps} = useT();
  const clickAt = rel(el, el.clickAt, fps, 18);
  const cur = interpolate(f, [6, clickAt], [140, 0], {...clamp, easing: easeOut});
  const press = f >= clickAt && f < clickAt + 4 ? 0.85 : 1;
  return (
    <AbsoluteFill style={{opacity: fadeOut(f, dur)}}>
      <div style={{position: 'absolute', left: 90, top: el.y ?? 310, width: 900, height: 170, ...glass(18), display: 'flex', alignItems: 'center', padding: '0 40px', gap: 30, ...slideIn(f, 0, 0, -40, 10)}}>
        <div style={{fontFamily: FONT_SANS, fontWeight: 900, fontSize: 56, color: '#fff'}}>{el.logo ?? 'M'}</div>
        <div style={{flex: 1}}>
          <div style={{fontFamily: FONT_SANS, fontWeight: 800, fontSize: 44, color: '#fff', letterSpacing: '-0.02em'}}>{el.name}</div>
          <div style={{fontFamily: FONT_SANS, fontWeight: 500, fontSize: 28, color: 'rgba(255,255,255,0.8)'}}>{el.handle}</div>
        </div>
        <div style={{fontFamily: FONT_SANS, fontWeight: 800, fontSize: 32, color: '#fff', transform: `scale(${press})`}}>{f >= clickAt ? el.done ?? 'Đã follow' : el.button ?? 'Follow'}</div>
        <svg style={{position: 'absolute', right: 70 - cur * 0.4, top: 90 + cur * 0.5}} width="44" height="52" viewBox="0 0 44 52"><path d="M4 4 L40 22 L24 26 L32 46 L26 48 L18 28 L6 38 Z" fill="#fff" stroke="#333" strokeWidth="2" /></svg>
      </div>
    </AbsoluteFill>
  );
};

/* 13. carousel — dải thumbnail chạy ngang phía trên (B-roll "nhiều video") */
const Carousel: React.FC<P> = ({el, dur}) => {
  const {f} = useT();
  const imgs: string[] = el.images ?? [];
  const list = [...imgs, ...imgs, ...imgs];
  const speed = el.speed ?? 6;
  return (
    <AbsoluteFill style={{opacity: fadeOut(f, dur) * interpolate(f, [0, 8], [0, 1], clamp), filter: f < 8 ? `blur(${(8 - f) * 1.5}px)` : undefined}}>
      <div style={{position: 'absolute', top: el.y ?? 110, left: -f * speed, display: 'flex', gap: 18}}>
        {list.map((im, i) => (
          <Thumb key={i} file={im} border={0} radius={8} style={{width: 150, height: 250, flexShrink: 0}} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

/* 14. phoneFan — quạt điện thoại / thẻ dọc phía trên đầu */
const PhoneFan: React.FC<P> = ({el, dur}) => {
  const {f, fps} = useT();
  const imgs: string[] = el.images ?? [];
  const n = imgs.length || 5;
  return (
    <AbsoluteFill style={{opacity: fadeOut(f, dur)}}>
      {Array.from({length: n}).map((_, i) => {
        const r = (i - (n - 1) / 2) * 9;
        const x = 540 + (i - (n - 1) / 2) * 160;
        return (
          <div key={i} style={{position: 'absolute', left: x - 90, top: (el.y ?? 130) + Math.abs(i - (n - 1) / 2) * 30 + floatY(f, i, 6), width: 180, height: 340, ...pop(f, i * 2, fps), rotate: `${r}deg`}}>
            <Thumb file={imgs[i]} radius={22} border={6} style={{width: '100%', height: '100%', borderColor: '#1c1c1c'}} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/* 15. grid — lưới thumbnail trên nền kem (portfolio) */
const Grid: React.FC<P> = ({el, dur}) => {
  const {f, fps} = useT();
  const imgs: string[] = el.images ?? [];
  const cols = el.cols ?? 3;
  return (
    <AbsoluteFill style={{opacity: fadeOut(f, dur), alignItems: 'center', justifyContent: 'center'}}>
      <div style={{display: 'grid', gridTemplateColumns: `repeat(${cols}, 250px)`, gap: 22}}>
        {imgs.map((im, i) => (
          <div key={i} style={{...pop(f, i * 2, fps)}}>
            <Thumb file={im} radius={12} border={0} style={{width: 250, height: 420, boxShadow: '0 14px 30px rgba(140,70,35,0.3)'}} />
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/* 16. stamp — tag kính xoay nghiêng */
const Stamp: React.FC<P> = ({el, dur}) => {
  const {f} = useT();
  const a = blurInOut(f, 0, dur, 10, 6);
  const s = interpolate(f, [0, 10], [1.6, 1], {...clamp, easing: easeOut});
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: el.x ?? 540, top: el.y ?? 330, transform: `translate(-50%,-50%) rotate(${el.rotate ?? -7}deg) scale(${s})`, opacity: a.opacity, filter: a.filter}}>
        <div style={{...glass(16), padding: '10px 40px 18px'}}>
          <span style={{fontFamily: FONT_SERIF, fontStyle: 'italic', fontWeight: 800, fontSize: el.size ?? 110, ...gradText('linear-gradient(180deg,#FFFFFF 40%,#FFE0CE 100%)'), filter: SHADOW_TEXT}}>{el.text}</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* 17. image — ảnh/video tuỳ ý (B-roll tự do) */
const ImageEl: React.FC<P> = ({el, dur}) => {
  const {f} = useT();
  const a = slideIn(f, 0, el.fromX ?? 0, el.fromY ?? 40, 12);
  return (
    <AbsoluteFill style={{opacity: fadeOut(f, dur)}}>
      <div style={{position: 'absolute', left: el.x ?? 140, top: el.y ?? 300, width: el.w ?? 800, height: el.h ?? 600, ...a, transform: `${a.transform} rotate(${el.rotate ?? 0}deg)`}}>
        <Thumb file={el.file} radius={el.radius ?? 18} border={el.border ?? 0} style={{width: '100%', height: '100%'}} />
      </div>
    </AbsoluteFill>
  );
};

const MAP: Record<string, React.FC<P>> = {
  floatCards: FloatCards,
  statCard: StatCard,
  folderTree: FolderTree,
  glassList: GlassList,
  progress: Progress,
  chips: Chips,
  counter: Counter,
  checklist: Checklist,
  vsCards: VsCards,
  quote: Quote,
  commentCard: CommentCard,
  followCard: FollowCard,
  carousel: Carousel,
  phoneFan: PhoneFan,
  grid: Grid,
  stamp: Stamp,
  image: ImageEl,
};

export const ELEMENT_TYPES = Object.keys(MAP);

export const Elements: React.FC<{elements: Element[]}> = ({elements}) => {
  const {fps} = useVideoConfig();
  return (
    <>
      {elements.map((el, i) => {
        const Comp = MAP[el.type];
        if (!Comp) return null;
        const from = Math.round(el.start * fps);
        const dur = Math.max(1, Math.round((el.end - el.start) * fps));
        return (
          <Sequence key={i} from={from} durationInFrames={dur} name={`${el.type} ${el.start}s`}>
            <Comp el={el} dur={dur} />
          </Sequence>
        );
      })}
    </>
  );
};
