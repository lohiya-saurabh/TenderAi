import web from '../web/tailwind.config.js';

/** The web app's design tokens and type scale, scanning the video and the components it reuses. */
export default {
  ...web,
  content: ['./src/**/*.tsx', '../web/src/components/**/*.tsx'],
};
