#!/usr/bin/env python3
"""
Tổng hợp nhạc nền lo-fi house ấm (100% tự tạo bằng code -> không vướng bản quyền), khớp mốc cảnh.

  python3 gen_music.py out.wav --dur 8.8 --drop 4.76 --break 7.95 8.18 --bpm 124 --key F

- intro (0 -> drop): pad ấm + keys + hi-hat nhẹ + vinyl, riser 1 nhịp trước drop
- drop: kick 4/4, clap, bass, pad nén theo kick (sidechain) — drop luôn rơi đúng phách mạnh
- break (tuỳ chọn): tắt nhạc để nhấn câu chốt, vào lại có crash
Gắn vào timeline: "music": {"file": "music.wav", "volume": 0.5}  (file đã master sẵn ~-24 LUFS so với giọng)
"""
import argparse, wave
import numpy as np

SR = 44100
NOTE = {'C': 0, 'C#': 1, 'D': 2, 'D#': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'G#': 8, 'A': 9, 'A#': 10, 'B': 11}


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def lowpass(x, cutoff):
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)):  # một cực, đủ cho pad
        acc = (1 - a) * x[i] + a * acc; y[i] = acc
    return y


def lp_fast(x, cutoff, passes=2):
    # lọc thông thấp nhanh bằng FFT (dùng cho tín hiệu dài)
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / cutoff) ** (2 * passes))
    return np.fft.irfft(X, len(x))


def hp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (cutoff / np.maximum(f, 1)) ** 4)
    return np.fft.irfft(X, len(x))


def env(n, a, r, sustain=True):
    e = np.ones(n)
    na, nr = int(a * SR), int(r * SR)
    if na: e[:na] = np.linspace(0, 1, na)
    if nr and nr < n: e[-nr:] *= np.linspace(1, 0, nr)
    return e


def add(buf, sig, t):
    i = int(t * SR)
    if i >= len(buf): return
    sig = sig[: len(buf) - i]
    buf[i:i + len(sig)] += sig


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('out'); ap.add_argument('--dur', type=float, required=True)
    ap.add_argument('--drop', type=float, default=None, help='giây kick/bass vào (thường = lúc đổi clip/cảnh lớn)')
    ap.add_argument('--break', dest='brk', type=float, nargs=2, default=None, help='tắt nhạc từ..đến (nhấn câu chốt)')
    ap.add_argument('--bpm', type=float, default=124); ap.add_argument('--key', default='F')
    ap.add_argument('--seed', type=int, default=7)
    a = ap.parse_args()
    rng = np.random.default_rng(a.seed)
    beat = 60 / a.bpm; bar = 4 * beat
    drop = a.drop if a.drop is not None else min(a.dur * 0.4, 2 * bar)
    t0 = drop % bar - bar  # pha lưới để drop rơi đúng phách 1
    n = int((a.dur + 1.0) * SR)
    pad, keys, bass, drums, fx = (np.zeros(n) for _ in range(5))

    root = 48 + NOTE[a.key.upper()]  # F3
    # vòng hợp âm ấm: Imaj7 – vi7 – IVmaj7 – V(sus)   (vd F: Fmaj7 Dm7 Bbmaj7 Csus)
    prog = [[0, 4, 7, 11], [-3, 0, 4, 7], [5, 9, 12, 16], [7, 12, 14, 19]]
    bass_roots = [0, -3, 5, 7]

    k = 0; t = t0
    while t < a.dur + bar:
        ch = prog[k % 4]; L = bar
        if t + L > 0:
            nn = int(L * SR) + int(0.6 * SR); tt = np.arange(nn) / SR
            s = np.zeros(nn)
            for iv in ch:
                f = hz(root + 12 + iv)
                for d in (-0.08, 0.0, 0.08):  # 3 osc lệch nhẹ -> dày, ấm
                    ph = rng.random() * 2 * np.pi
                    s += (2 * ((f * (1 + d / 100) * tt + ph / (2 * np.pi)) % 1) - 1) * 0.06
            s = lp_fast(s, 1400) * env(nn, 0.25, 0.6)
            add(pad, s, max(t, 0) if t < 0 else t) if t >= 0 else add(pad, s[int(-t * SR):], 0)
            # keys kiểu Rhodes: sine + hoạ âm, stab ở phách lẻch (offbeat)
            for b in range(4):
                tb = t + b * beat + beat / 2
                if tb < 0 or tb > a.dur: continue
                m = int(0.45 * SR); tm = np.arange(m) / SR
                s2 = np.zeros(m)
                for iv in ch[1:]:
                    f = hz(root + 24 + iv)
                    s2 += (np.sin(2 * np.pi * f * tm) + 0.25 * np.sin(4 * np.pi * f * tm)) * np.exp(-tm * 7)
                s2 *= 0.05 * (1 + 0.15 * np.sin(2 * np.pi * 5 * tm))
                add(keys, s2, tb)
            # bass sau drop: nốt gốc mỗi phách, nhấn nhẹ phách lẻch
            for b in range(4):
                tb = t + b * beat
                if tb < drop - 1e-3 or tb > a.dur: continue
                m = int(beat * 0.9 * SR); tm = np.arange(m) / SR
                f = hz(root - 12 + bass_roots[k % 4])
                s3 = np.sin(2 * np.pi * f * tm) + 0.3 * np.sin(4 * np.pi * f * tm)
                s3 = np.tanh(1.6 * s3) * env(m, 0.005, 0.08) * 0.32
                add(bass, s3, tb)
        t += L; k += 1

    # trống
    nb = int(np.ceil((a.dur - t0) / beat)) + 1
    for i in range(nb):
        tb = t0 + i * beat
        if tb < 0 or tb > a.dur: continue
        post = tb >= drop - 1e-3
        # hi-hat offbeat (intro nhỏ, sau drop to hơn)
        th = tb + beat / 2
        m = int(0.07 * SR); hh = hp_fast(rng.standard_normal(m), 7000) * np.exp(-np.arange(m) / SR * 60)
        add(drums, hh * (0.10 if post else 0.05), th)
        if post:
            m = int(0.35 * SR); tm = np.arange(m) / SR
            f = 45 + 110 * np.exp(-tm * 30)
            kick = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tm * 9) * 0.9
            add(drums, kick, tb)
            if (i - int(round((drop - t0) / beat))) % 2 == 1:  # clap phách 2 & 4
                m = int(0.18 * SR); cl = hp_fast(rng.standard_normal(m), 1200) * np.exp(-np.arange(m) / SR * 22) * 0.22
                add(drums, cl, tb)

    # sidechain: pad/keys "thở" theo kick sau drop
    tt = np.arange(n) / SR
    ph = ((tt - t0) % beat) / beat
    duck = np.where(tt >= drop, 0.45 + 0.55 * np.clip(ph / 0.45, 0, 1) ** 0.7, 1.0)
    pad *= duck; keys *= np.where(tt >= drop, 0.6 + 0.4 * duck, 1.0)

    # riser 1 nhịp trước drop + crash ở drop
    m = int(bar / 2 * SR)
    if drop - bar / 2 > 0:
        r = hp_fast(rng.standard_normal(m), 2500) * np.linspace(0, 1, m) ** 2 * 0.12
        add(fx, r, drop - bar / 2)
    m = int(1.2 * SR); cr = hp_fast(rng.standard_normal(m), 5000) * np.exp(-np.arange(m) / SR * 3) * 0.12
    add(fx, cr, drop)
    # vinyl crackle lo-fi
    vin = (rng.random(n) > 0.9993) * rng.standard_normal(n) * 0.25 + rng.standard_normal(n) * 0.004
    fx += lp_fast(vin, 6000)

    mix = pad + keys * 1.0 + bass + drums + fx
    # break: tắt sạch rồi vào lại có crash
    if a.brk:
        b0, b1 = a.brk
        g = np.ones(n); i0, i1 = int(b0 * SR), int(b1 * SR); fd = int(0.03 * SR)
        g[i0:i1] = 0; g[max(i0 - fd, 0):i0] = np.linspace(1, 0, min(fd, i0))
        g[i1:i1 + fd] = np.linspace(0, 1, fd)
        mix *= g
        add(mix, cr * 1.3, b1)

    mix = mix[: int(a.dur * SR)]
    fo = int(0.25 * SR); mix[-fo:] *= np.linspace(1, 0, fo)
    mix = np.tanh(mix * 1.2) / np.tanh(1.2)  # nén mềm
    mix = mix / (np.max(np.abs(mix)) + 1e-9) * 0.89
    st = np.stack([mix, np.roll(mix, int(0.012 * SR)) * 0.97], 1)  # stereo rộng nhẹ (Haas)
    with wave.open(a.out, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((st * 32767).astype('<i2').tobytes())
    print(f'✓ {a.out}  {a.dur:.2f}s  {a.bpm:.0f} BPM  key {a.key}  drop {drop:.2f}s' + (f'  break {a.brk}' if a.brk else ''))


if __name__ == '__main__':
    main()
