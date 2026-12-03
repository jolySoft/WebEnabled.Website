import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Base styles first, so component styles imported by App come later in the cascade.
import './styles/global.css';
import content from 'virtual:content';
import { App } from './App.tsx';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

createRoot(root).render(
  <StrictMode>
    <App content={content} />
  </StrictMode>,
);
