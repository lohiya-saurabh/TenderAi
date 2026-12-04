import { Composition } from 'remotion';
import { loadFont as inter } from '@remotion/google-fonts/Inter';
import { loadFont as serif } from '@remotion/google-fonts/SourceSerif4';
import { loadFont as mono } from '@remotion/google-fonts/JetBrainsMono';
import '../../web/src/index.css';
import { Pitch } from './Pitch.js';
import timeline from './timeline.json';

const latin = { subsets: ['latin' as const] };
inter('normal', { ...latin, weights: ['400', '500', '600'] });
serif('normal', { ...latin, weights: ['400', '600'] });
serif('italic', { ...latin, weights: ['400'] });
mono('normal', { ...latin, weights: ['400', '500'] });

export const Root: React.FC = () => (
  <Composition
    id="Pitch"
    component={Pitch}
    durationInFrames={timeline.frames}
    fps={timeline.fps}
    width={1920}
    height={1080}
  />
);
