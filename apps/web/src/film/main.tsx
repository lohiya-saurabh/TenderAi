import ReactDOM from 'react-dom/client';
import '@/index.css';
import { Film } from './Film.js';

// Dev-only entry (apps/web/film.html) for scripts/pitch-video/render.mjs; not in the build.
const seg = new URLSearchParams(location.search).get('seg') ?? 'title';
const root = document.getElementById('root');
if (root) ReactDOM.createRoot(root).render(<Film seg={seg} />);
