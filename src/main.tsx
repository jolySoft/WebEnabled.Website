import { createRoot, hydrateRoot } from 'react-dom/client';
// Base styles first, so component styles imported by App come later in the cascade.
import './styles/global.css';
import content from 'virtual:content';
import { Root } from './App.tsx';
import { canonicalPath, knownSlugs } from './commands/routes.ts';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

const path = window.location.pathname;
const app = <Root content={content} path={path} />;

// Hydrate a page prerendered for this path (ADR 0006); anything else, such as
// the 404 page or the dev server's empty shell, renders afresh.
if (root.dataset.path === canonicalPath(path, knownSlugs(content))) hydrateRoot(root, app);
else {
  // Clear what was served (the 404 page shows home) before rendering this path.
  root.replaceChildren();
  createRoot(root).render(app);
}
