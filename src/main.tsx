import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
// Base styles first, so component styles imported by App come later in the cascade.
import './styles/global.css';
import content from 'virtual:content';
import { App } from './App.tsx';
import { canonicalPath, knownSlugs } from './commands/routes.ts';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

const path = window.location.pathname;
const app = (
  <StrictMode>
    <App content={content} path={path} />
  </StrictMode>
);

// Hydrate a page prerendered for this path (ADR 0006); anything else, such as
// the 404 page or the dev server's empty shell, renders afresh.
if (root.dataset.path === canonicalPath(path, knownSlugs(content))) hydrateRoot(root, app);
else createRoot(root).render(app);
