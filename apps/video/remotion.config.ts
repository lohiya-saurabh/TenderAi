import path from 'node:path';
import { Config } from '@remotion/cli/config';
import { enableTailwind } from '@remotion/tailwind';

// The video reuses the web app's tokens, Tailwind config and components (`@/` → apps/web/src).
Config.setVideoImageFormat('jpeg');
Config.overrideWebpackConfig((config) => {
  const withTailwind = enableTailwind(config, {
    configLocation: path.resolve(process.cwd(), 'tailwind.config.js'),
  });
  return {
    ...withTailwind,
    resolve: {
      ...withTailwind.resolve,
      alias: {
        ...(withTailwind.resolve?.alias as Record<string, string>),
        '@': path.resolve(process.cwd(), '../web/src'),
      },
      // The web sources import `./x.js` for `./x.tsx` (NodeNext style).
      extensionAlias: { '.js': ['.tsx', '.ts', '.js'] },
    },
  };
});
