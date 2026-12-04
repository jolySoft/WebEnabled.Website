import content from 'virtual:content';
import { createRenderer } from './render.tsx';

/** The server entry the prerender script loads (ADR 0006): the site's own content. */
export const { paths, links, page } = createRenderer(content);
