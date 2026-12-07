import {Config} from '@remotion/cli/config';

// 系统浏览器（这台机器用 Edge），避免 Remotion 去下载 headless shell
const browser = process.env.REMOTION_BROWSER_EXECUTABLE;
if (browser) {
  Config.setBrowserExecutable(browser);
}
Config.setChromiumOpenGlRenderer('angle');
Config.setVideoImageFormat('jpeg');
