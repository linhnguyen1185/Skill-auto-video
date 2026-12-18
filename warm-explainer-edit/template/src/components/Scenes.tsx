import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {clamp, easeOut, slideIn} from '../anim';
import {C} from '../theme';
import type {Scene, Timeline} from '../types';

export const OVERLAP = 4; // frame chồng lấn mỗi bên khi chuyển cảnh (blur dissolve ~8 frame)

const isVideo = (f: string) => /\.(mp4|mov|webm|m4v)$/i.test(f);
const src = (f: string) => (/^https?:/.test(f) ? f : staticFile(f));

/** Video nguồn, thời gian khớp timeline: frame local 0 = giây `fromSec` */
const Source: React.FC<{tl: Timeline; fromF: number; style?: React.CSSProperties; matte?: boolean}> = ({tl, fromF, style, matte}) => {
  const file = matte ? tl.sourceMatte! : tl.source;
  return (
    <OffthreadVideo
      src={src(file)}
      trimBefore={Math.max(0, fromF)}
      muted
      transparent={matte}
      style={{width: '100%', height: '100%', objectFit: 'cover', ...style}}
    />
  );
};

const punchScale = (tl: Timeline, t: number) => {
  for (const p of tl.punchIns ?? []) if (t >= p.start && t < p.end) return p;
  return null;
};

/* ---------- Nền ---------- */

export const CreamBg: React.FC = () => {
  const f = useCurrentFrame();
  const blob = (x: number, y: number, r: number, c: string, k: number) => (
    <div
      style={{
        position: 'absolute',
        left: `${x + Math.sin((f + k * 40) / 70) * 4}%`,
        top: `${y + Math.cos((f + k * 25) / 80) * 3}%`,
        width: r,
        height: r,
        borderRadius: '50%',
        background: c,
        filter: 'blur(120px)',
        transform: 'translate(-50%,-50%)',
      }}
    />
  );
  return (
    <AbsoluteFill style={{background: `linear-gradient(180deg, ${C.cream} 0%, #FAEFE6 55%, ${C.creamDeep} 100%)`, overflow: 'hidden'}}>
      {blob(15, 18, 700, 'rgba(247,190,155,0.55)', 0)}
      {blob(88, 52, 760, 'rgba(244,175,135,0.45)', 1)}
      {blob(30, 88, 680, 'rgba(250,205,175,0.6)', 2)}
      {blob(70, 8, 500, 'rgba(255,255,255,0.8)', 3)}
    </AbsoluteFill>
  );
};

export const BrownBg: React.FC<{tl: Timeline; fromF: number}> = ({tl, fromF}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: C.brownBg2}}>
      <AbsoluteFill style={{transform: 'scale(1.3)', filter: 'blur(42px) brightness(0.75) saturate(1.3)'}}>
        <Source tl={tl} fromF={fromF} />
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          background: `linear-gradient(180deg, rgba(120,70,38,0.72) 0%, rgba(80,45,22,0.70) 50%, rgba(35,20,10,0.85) 100%)`,
          mixBlendMode: 'multiply',
        }}
      />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(150,85,45,0.35), rgba(40,22,12,0.35))'}} />
      {/* lưới mờ */}
      <AbsoluteFill
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(255,215,190,0.05) 0 2px, transparent 2px 72px), repeating-linear-gradient(90deg, rgba(255,215,190,0.05) 0 2px, transparent 2px 72px)',
          maskImage: 'radial-gradient(ellipse at 50% 50%, black 30%, transparent 75%)',
        }}
      />
      {/* quầng sáng ấm + bokeh */}
      <div style={{position: 'absolute', left: '50%', top: `${46 + Math.sin(f / 60) * 2}%`, width: 900, height: 900, transform: 'translate(-50%,-50%)', borderRadius: '50%', background: 'radial-gradient(circle, rgba(240,140,80,0.35) 0%, transparent 65%)'}} />
      <div style={{position: 'absolute', left: '75%', top: '78%', width: 260, height: 260, borderRadius: '50%', background: 'rgba(255,150,90,0.35)', filter: 'blur(40px)'}} />
      <div style={{position: 'absolute', left: '12%', top: '70%', width: 180, height: 180, borderRadius: '50%', background: 'rgba(255,170,110,0.25)', filter: 'blur(36px)'}} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, transparent 45%, rgba(20,10,5,0.55) 100%)'}} />
    </AbsoluteFill>
  );
};

/* ---------- Layout ---------- */

const FullLayout: React.FC<{tl: Timeline; scene: Scene; fromF: number}> = ({tl, scene, fromF}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = (fromF + f) / fps;
  const p = punchScale(tl, t);
  const scale = (scene.zoom ?? 1) * (p?.scale ?? 1);
  const blur = scene.blurIn ? interpolate(f, [OVERLAP, OVERLAP + 14], [18, 0], {...clamp, easing: easeOut}) : 0;
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: '#000'}}>
      <AbsoluteFill style={{transform: `scale(${scale})`, transformOrigin: p?.origin ?? '50% 35%', filter: blur ? `blur(${blur}px)` : undefined}}>
        <Source tl={tl} fromF={fromF} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Cửa sổ macOS chứa quay màn hình / ảnh */
export const MacWindow: React.FC<{file?: string; startSec?: number; style?: React.CSSProperties; zoom?: number}> = ({file, startSec = 0, style, zoom = 1}) => {
  const {fps} = useVideoConfig();
  return (
    <div style={{background: '#fff', borderRadius: 18, overflow: 'hidden', boxShadow: '0 24px 60px rgba(150,80,40,0.25), 0 2px 0 rgba(255,255,255,0.8) inset', border: '1px solid rgba(200,150,120,0.25)', display: 'flex', flexDirection: 'column', ...style}}>
      <div style={{height: 40, display: 'flex', alignItems: 'center', gap: 10, padding: '0 18px', background: '#F7F4F2', borderBottom: '1px solid #ECE6E1', flexShrink: 0}}>
        {['#FF5F57', '#FEBC2E', '#28C840'].map((c) => (
          <div key={c} style={{width: 14, height: 14, borderRadius: 7, background: c}} />
        ))}
      </div>
      <div style={{flex: 1, overflow: 'hidden', position: 'relative', background: '#fff'}}>
        <div style={{position: 'absolute', inset: 0, transform: `scale(${zoom})`, transformOrigin: '50% 30%'}}>
          {file ? (
            isVideo(file) ? (
              <OffthreadVideo src={src(file)} trimBefore={Math.round(startSec * fps)} muted style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 0%'}} />
            ) : (
              <Img src={src(file)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 0%'}} />
            )
          ) : (
            <div style={{width: '100%', height: '100%', background: 'linear-gradient(135deg,#fff,#f3ece7)'}} />
          )}
        </div>
      </div>
    </div>
  );
};

// Hình học layout split (khung 1080x1920)
export const SPLIT = {screen: {x: 88, y: 196, w: 904, h: 560}, face: {x: 118, y: 1398, w: 844, h: 480}, capY: 0.48};

const SplitLayout: React.FC<{tl: Timeline; scene: Scene; fromF: number}> = ({tl, scene, fromF}) => {
  const f = useCurrentFrame();
  const {width, height, durationInFrames} = useVideoConfig();
  const {screen, face} = SPLIT;
  const zoom = interpolate(f, [0, 300], [1, 1.06], clamp);
  // video khuôn mặt: rộng = thẻ * 1.0, căn theo facePos
  const vidW = face.w * 1.05;
  const vidH = (vidW * height) / width;
  const [, py] = (scene.facePos ?? '50% 24%').split(' ').map((s) => parseFloat(s) / 100);
  const offY = -(vidH - face.h) * py;
  const offX = -(vidW - face.w) / 2;
  const POP = 320;
  const enter = slideIn(f, OVERLAP, 0, 60, 12);
  const vid = (matte: boolean) => (
    <div style={{position: 'absolute', left: offX, top: offY + (matte ? POP : 0), width: vidW, height: vidH}}>
      <Source tl={tl} fromF={fromF} matte={matte} />
    </div>
  );
  return (
    <AbsoluteFill>
      <CreamBg />
      {scene.screen ? (
        <div style={{position: 'absolute', left: screen.x, top: screen.y, width: screen.w, height: screen.h, ...slideIn(f, OVERLAP, 0, -40, 12)}}>
          <MacWindow file={scene.screen === 'blank' ? undefined : scene.screen} startSec={scene.screenStart} zoom={zoom} style={{width: '100%', height: '100%'}} />
        </div>
      ) : null}
      <div style={{position: 'absolute', left: face.x, top: face.y, width: face.w, height: face.h, ...enter}}>
        <div style={{position: 'absolute', inset: 0, borderRadius: 22, overflow: 'hidden', boxShadow: '0 20px 50px rgba(140,70,35,0.28)', border: '2px solid rgba(255,255,255,0.7)'}}>{vid(false)}</div>
        {tl.sourceMatte ? (
          <div style={{position: 'absolute', left: 0, top: -POP, width: face.w, height: face.h + POP, overflow: 'hidden', borderBottomLeftRadius: 22, borderBottomRightRadius: 22}}>{vid(true)}</div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

/** B-roll full khung: video/ảnh stock, crop 9:16, zoom chậm (Ken Burns), gradient tối dưới để caption dễ đọc */
const BrollLayout: React.FC<{scene: Scene}> = ({scene}) => {
  const f = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const file = scene.media;
  const z = interpolate(f, [0, durationInFrames], scene.zoomOut ? [1.12, 1.0] : [1.0, 1.12], clamp);
  const style: React.CSSProperties = {width: '100%', height: '100%', objectFit: 'cover', objectPosition: scene.mediaPos ?? '50% 50%'};
  return (
    <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `scale(${z})`}}>
        {!file ? null : isVideo(file) ? (
          <OffthreadVideo src={src(file)} trimBefore={Math.round((scene.mediaStart ?? 0) * fps)} muted style={style} />
        ) : (
          <Img src={src(file)} style={style} />
        )}
      </AbsoluteFill>
      {/* chỉnh màu ấm cho hợp tông + gradient đọc chữ */}
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(60,30,15,0.10) 0%, rgba(60,30,15,0.0) 40%, rgba(25,12,5,0.62) 100%)'}} />
      <AbsoluteFill style={{background: 'rgba(255,170,120,0.08)', mixBlendMode: 'soft-light'}} />
    </AbsoluteFill>
  );
};

/* ---------- Scene wrapper với blur-dissolve ---------- */

const SceneView: React.FC<{tl: Timeline; scene: Scene; first: boolean; fromF: number}> = ({tl, scene, first, fromF}) => {
  const f = useCurrentFrame();
  const p = first ? 1 : interpolate(f, [0, OVERLAP * 2], [0, 1], {...clamp, easing: easeOut});
  const blur = (1 - p) * 24;
  const sc = 1 + (1 - p) * 0.06;
  let body: React.ReactNode;
  if (scene.layout === 'split') body = <SplitLayout tl={tl} scene={scene} fromF={fromF} />;
  else if (scene.layout === 'brown') body = <BrownBg tl={tl} fromF={fromF} />;
  else if (scene.layout === 'cream') body = <CreamBg />;
  else if (scene.layout === 'broll') body = <BrollLayout scene={scene} />;
  else body = <FullLayout tl={tl} scene={scene} fromF={fromF} />;
  return <AbsoluteFill style={{opacity: p, filter: blur > 0.1 ? `blur(${blur}px)` : undefined, transform: `scale(${sc})`}}>{body}</AbsoluteFill>;
};

export const Scenes: React.FC<{tl: Timeline}> = ({tl}) => {
  const {fps} = useVideoConfig();
  return (
    <>
      {tl.scenes.map((s, i) => {
        const startF = Math.round(s.start * fps);
        const endF = Math.round(s.end * fps);
        const from = Math.max(0, startF - (i === 0 ? 0 : OVERLAP));
        const dur = endF + OVERLAP - from;
        return (
          <Sequence key={i} from={from} durationInFrames={dur} name={`${s.layout} ${s.start}s`}>
            <SceneView tl={tl} scene={s} first={i === 0} fromF={from} />
          </Sequence>
        );
      })}
    </>
  );
};
