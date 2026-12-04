import { useEffect, useRef } from 'react';
import type { Content, ListCopy } from '../content/types.ts';
import { Empty } from './screens.tsx';
import { Rows, type Row } from './tabScreens.tsx';

/**
 * Fills in `{count}` as the number, and `{count client|clients}` as the number
 * with the singular or plural word (content/README.md).
 */
export const fillCount = (text: string, count: number) =>
  text.replace(/\{count(?: ([^|}]+)\|([^}]+))?\}/g, (_, one?: string, many?: string) =>
    one === undefined ? String(count) : `${count} ${count === 1 ? one : many}`,
  );

/**
 * A list screen (reference/html/services-list.html, clients-list.html): the
 * intro naming the list, its rows, then the footnote, from lists.md. With
 * nothing to list, its empty line instead.
 */
function ListScreen({
  name,
  copy,
  rows,
  numbered = true,
  className,
}: {
  name: string;
  copy: ListCopy | undefined;
  rows: Row[];
  numbered?: boolean;
  className: string;
}) {
  const fill = (text: string) => fillCount(text, rows.length);
  if (rows.length === 0) {
    return copy ? <p className="muted">{fill(copy.empty)}</p> : <Empty command={name} />;
  }
  return (
    <div className="list-screen spaced">
      {/* The intro names the list; without lists.md, the command does. */}
      <Rows
        label={copy ? fill(copy.intro) : name}
        hideLabel={!copy}
        rows={rows}
        numbered={numbered}
        className={className}
      />
      {copy && <p className="muted footnote">{fill(copy.footnote)}</p>}
    </div>
  );
}

/** `services`: each service's name and one line. */
export function ServicesList({ content }: { content: Content }) {
  return (
    <ListScreen
      name="services"
      copy={content.lists?.services}
      numbered={false}
      className="services-list"
      rows={content.services.map((service) => ({
        key: service.slug,
        command: `services ${service.slug}`,
        title: service.name,
        detail: service.summary,
      }))}
    />
  );
}

/** `clients`: numbered rows of name, sector, project count and years. */
export function ClientsList({ content }: { content: Content }) {
  const copy = content.lists?.clients;
  return (
    <ListScreen
      name="clients"
      copy={copy}
      className="counted"
      rows={content.clients.map((client) => ({
        key: client.slug,
        command: `clients ${client.slug}`,
        title: client.name,
        detail: client.sector,
        count: fillCount(copy?.projects ?? '{count}', client.projects.length),
        year: client.years,
      }))}
    />
  );
}

/** `writing`: numbered rows of title, summary and date. */
export function WritingList({ content }: { content: Content }) {
  return (
    <ListScreen
      name="writing"
      copy={content.lists?.writing}
      className="dated"
      rows={content.articles.map((article) => ({
        key: article.slug,
        command: `writing ${article.slug}`,
        title: article.title,
        detail: article.summary,
        year: article.date,
      }))}
    />
  );
}

/** `cv --download`: starts the download once, and leaves a link to it. */
export function Download({ path }: { path: string }) {
  const link = useRef<HTMLAnchorElement>(null);
  // Once per printed entry, even if an effect runs twice (React's StrictMode).
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    link.current?.click();
  }, []);
  return (
    <p>
      Downloading{' '}
      <a ref={link} href={path} download>
        {path.slice(1)}
      </a>
      .
    </p>
  );
}
