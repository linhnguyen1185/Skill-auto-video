// Schema timeline.json - mọi thời gian tính bằng GIÂY trên timeline đầu ra.

export type Layout = 'full' | 'split' | 'brown' | 'cream' | 'broll';

export type Scene = {
  start: number;
  end: number;
  layout: Layout;
  /** split: ảnh/video quay màn hình đặt trong cửa sổ macOS phía trên */
  screen?: string;
  screenStart?: number; // giây bắt đầu trong file screen (nếu là video)
  /** split: vị trí khuôn mặt trong thẻ cam dưới (object-position %, mặc định "50% 30%") */
  facePos?: string;
  /** full: zoom cơ bản (punch-in), vd 1.12 */
  zoom?: number;
  /** cảnh mở đầu: khung hình bắt đầu mờ rồi nét */
  blurIn?: boolean;
  /** broll: file video/ảnh stock (vd "broll/b1.mp4"), giây bắt đầu trong clip, vị trí crop, zoom ngược */
  media?: string;
  mediaStart?: number;
  mediaPos?: string;
  zoomOut?: boolean;
};

export type LineStyle =
  | 'small' // sans trắng nhỏ (dòng 1)
  | 'accent' // sans đậm to, gradient trắng-hồng (dòng 2)
  | 'serif' // Playfair italic đậm, gradient đào
  | 'serifBox' // serif italic trong hộp kính
  | 'cream' // chữ nâu trên nền kem, *từ* trong dấu sao = cam
  | 'creamSerif' // serif italic cam trên nền kem
  | 'creamPill' // serif cam trong viên thuốc trắng nổi (File làm việc của AI)
  | 'hero'; // chữ khổng lồ 3D (hook)

export type CaptionLine = {
  text: string;
  style?: LineStyle;
  at?: number; // giây xuất hiện (mặc định = caption.start)
  perWord?: boolean; // hiện từng từ
  size?: number; // ghi đè cỡ chữ px (trên khung 1080)
  rotate?: number;
};

export type Caption = {
  start: number;
  end: number;
  /** vị trí dọc theo tỉ lệ khung (0 = trên, 1 = dưới). Mặc định 0.64 (full) */
  y?: number;
  /** vị trí ngang 0..1 (tâm). Mặc định 0.5 */
  x?: number;
  align?: 'center' | 'left' | 'right';
  lines: CaptionLine[];
};

export type Element = {type: string; start: number; end: number; [k: string]: any};

export type Sfx = {t: number; file: string; volume?: number};

export type Timeline = {
  fps: number;
  width: number;
  height: number;
  duration: number;
  source: string; // video nói chuyện (đã jump-cut) trong public/
  sourceMatte?: string | null; // webm có alpha (tách nền) cho hiệu ứng đầu "trồi" khỏi thẻ
  voiceVolume?: number;
  music?: {file: string; volume?: number; cuts?: [number, number][]} | null;
  autoSfx?: boolean; // tự thêm whoosh khi đổi cảnh, pop khi chữ/thẻ xuất hiện
  sfxVolume?: number;
  scenes: Scene[];
  punchIns?: {start: number; end: number; scale: number; origin?: string}[];
  captions: Caption[];
  elements: Element[];
  sfx?: Sfx[];
};
