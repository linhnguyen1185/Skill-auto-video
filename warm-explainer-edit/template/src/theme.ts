import {loadFont as loadInter} from '@remotion/google-fonts/Inter';
import {loadFont as loadPlayfair} from '@remotion/google-fonts/PlayfairDisplay';

const inter = loadInter('normal', {
  weights: ['500', '600', '700', '800', '900'],
  subsets: ['latin', 'latin-ext', 'vietnamese'],
});
const playfair = loadPlayfair('italic', {
  weights: ['600', '700', '800', '900'],
  subsets: ['latin', 'latin-ext', 'vietnamese'],
});

export const FONT_SANS = inter.fontFamily;
export const FONT_SERIF = playfair.fontFamily;

// Bảng màu kem – đào – nâu ấm
export const C = {
  white: '#FFFFFF',
  cream: '#FBF4EE',
  creamDeep: '#F6E6DA',
  peach: '#F7C9AE',
  peachLight: '#FFE3D1',
  orange: '#E07B45', // chữ cam trên nền kem
  orangeDeep: '#C95F35',
  terracotta: '#D9714D', // thẻ cam
  terracottaDeep: '#B9573A',
  brownText: '#5A3A28', // chữ nâu đậm trên nền kem
  brownBg1: '#6B3E22',
  brownBg2: '#2A170C',
  glassFill: 'rgba(70, 40, 25, 0.38)',
  glassBorder: 'rgba(255, 222, 200, 0.55)',
  strike: '#E0555A',
};

// Gradient chữ
export const G = {
  // chữ sans nhấn trên nền video: trắng -> hồng đào
  sansOnVideo: 'linear-gradient(180deg, #FFFFFF 15%, #FFD2BA 100%)',
  // serif italic trên nền video
  serifOnVideo: 'linear-gradient(180deg, #FFE9DC 0%, #F4A783 100%)',
  // serif italic trên nền kem
  serifOnCream: 'linear-gradient(180deg, #F0A060 0%, #D9652B 100%)',
  // số lớn trên nền kem (99%)
  numberOnCream: 'linear-gradient(180deg, #F2A15A 0%, #D86A2A 60%, #9C4A1E 100%)',
  // chữ trong thẻ cam
  onCard: 'linear-gradient(180deg, #FFFFFF 30%, #FFD9C4 100%)',
};

export const SHADOW_TEXT = 'drop-shadow(0 4px 14px rgba(0,0,0,0.35))';
export const SHADOW_TEXT_SOFT = 'drop-shadow(0 2px 6px rgba(0,0,0,0.35))';

export const gradText = (g: string): React.CSSProperties => ({
  backgroundImage: g,
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  color: 'transparent',
  WebkitTextFillColor: 'transparent',
});

export const glass = (radius = 18): React.CSSProperties => ({
  background: C.glassFill,
  backdropFilter: 'blur(16px) saturate(1.2)',
  WebkitBackdropFilter: 'blur(16px) saturate(1.2)',
  border: `2px solid ${C.glassBorder}`,
  borderRadius: radius,
  boxShadow:
    'inset 0 1px 0 rgba(255,255,255,0.35), inset 0 -10px 30px rgba(255,170,130,0.12), 0 10px 30px rgba(0,0,0,0.25)',
});
