#!/usr/bin/env bash
# Tạo bộ SFX tổng hợp (không bản quyền) cho template: whoosh, pop, tick, ding, riser, click, typing, scratch, impact.
# Dùng: bash gen_sfx.sh <thư_mục_đích>   (mặc định: ../template/public/sfx)
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
OUT="${1:-$HERE/../template/public/sfx}"
mkdir -p "$OUT"
FF="$("$HERE/ffmpeg_path.sh")"
R=44100
gen() { "$FF" -hide_banner -loglevel error -y "$@"; }

# whoosh: nhiễu hồng lọc, vào nhanh ra chậm, flanger tạo chuyển động
gen -f lavfi -i "anoisesrc=color=pink:d=0.55:a=0.9:r=$R" -af "highpass=f=300,lowpass=f=6000,flanger=delay=6:depth=6:speed=2,afade=t=in:d=0.28:curve=exp,afade=t=out:st=0.28:d=0.27:curve=exp,volume=1.6,aformat=channel_layouts=stereo" "$OUT/whoosh.wav"
gen -f lavfi -i "anoisesrc=color=pink:d=0.8:a=0.6:r=$R" -af "highpass=f=500,lowpass=f=4000,aphaser,afade=t=in:d=0.35,afade=t=out:st=0.35:d=0.45,volume=1.2,aformat=channel_layouts=stereo" "$OUT/swoosh_soft.wav"
# pop: sine tụt cao độ, tắt nhanh
gen -f lavfi -i "aevalsrc='0.8*sin(2*PI*(500+900*exp(-t*45))*t)*exp(-t*38)':d=0.16:s=$R" -af "aformat=channel_layouts=stereo" "$OUT/pop.wav"
# tick: click nhẹ khi chữ hiện
gen -f lavfi -i "aevalsrc='0.6*sin(2*PI*2400*t)*exp(-t*180)':d=0.05:s=$R" -af "aformat=channel_layouts=stereo" "$OUT/tick.wav"
# ding: chuông sáng khi số đổi
gen -f lavfi -i "aevalsrc='0.45*(sin(2*PI*1318*t)+0.6*sin(2*PI*2637*t)+0.3*sin(2*PI*3951*t))*exp(-t*3.2)':d=1.3:s=$R" -af "aecho=0.8:0.6:60:0.25,aformat=channel_layouts=stereo" "$OUT/ding.wav"
# riser: quét tần số lên cho bộ đếm
gen -f lavfi -i "aevalsrc='0.35*sin(2*PI*(180*t+900*t*t))*min(1,t*3)*(1-t/0.8)':d=0.8:s=$R" -af "aformat=channel_layouts=stereo" "$OUT/riser.wav"
# click chuột
gen -f lavfi -i "aevalsrc='0.9*(sin(2*PI*3200*t)*exp(-t*400)+between(t,0.06,0.2)*sin(2*PI*2600*(t-0.06))*exp(-(t-0.06)*420))':d=0.2:s=$R" -af "aformat=channel_layouts=stereo" "$OUT/click.wav"
# typing: chuỗi phím gõ ~1s
gen -f lavfi -i "aevalsrc='0.7*sin(2*PI*(1800+400*sin(t*37))*t)*exp(-mod(t,0.085)*260)*lt(t,1.1)':d=1.1:s=$R" -af "highpass=f=900,aformat=channel_layouts=stereo" "$OUT/typing.wav"
# scratch: gạch ngang
gen -f lavfi -i "anoisesrc=color=white:d=0.22:a=0.5:r=$R" -af "bandpass=f=2500:w=1800,afade=t=in:d=0.03,afade=t=out:st=0.08:d=0.14,aformat=channel_layouts=stereo" "$OUT/scratch.wav"
# impact: boom trầm cho điểm nhấn / cắt nhạc
gen -f lavfi -i "aevalsrc='0.9*sin(2*PI*(48+60*exp(-t*12))*t)*exp(-t*3.5)':d=1.2:s=$R" -af "aformat=channel_layouts=stereo" "$OUT/impact.wav"
echo "SFX -> $OUT"; ls "$OUT"
