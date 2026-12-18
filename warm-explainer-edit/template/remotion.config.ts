import {Config} from '@remotion/cli/config';
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(92);
Config.setCodec('h264');
Config.setCrf(18);
Config.setPixelFormat('yuv420p');
Config.setEntryPoint('src/index.ts');
Config.setConcurrency(4);
// Nếu không tải được Chrome Headless Shell (mạng chặn), dùng Chrome cài sẵn:
//   REMOTION_BROWSER="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
if (process.env.REMOTION_BROWSER) Config.setBrowserExecutable(process.env.REMOTION_BROWSER);
