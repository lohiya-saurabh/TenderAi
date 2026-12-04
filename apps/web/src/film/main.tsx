import ReactDOM from 'react-dom/client';
import '@/index.css';
import { Film } from './Film.js';

// Dev-only entry (apps/web/film.html) for apps/video/scripts/media.mjs; not in the build.
const seg = new URLSearchParams(location.search).get('seg') ?? 'extract';
const root = document.getElementById('root');
if (root) ReactDOM.createRoot(root).render(<Film seg={seg} />);
