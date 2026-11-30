import {Config} from '@remotion/cli/config';

// PNG frames: no JPEG banding in gradients and dark scenes.
Config.setVideoImageFormat('png');
Config.setOverwriteOutput(true);
// GPU compositing. 'angle' is several times faster than the software default on Windows and macOS.
// On a Linux server without a GPU, set REMOTION_GL=swangle.
Config.setChromiumOpenGlRenderer((process.env.REMOTION_GL as 'angle' | 'swangle' | undefined) ?? 'angle');
// Tag BT.709 so players don't shift the colours.
Config.setColorSpace('bt709');
