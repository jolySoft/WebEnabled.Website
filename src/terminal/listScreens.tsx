import { useEffect, useId, useRef, type ReactNode } from 'react';
import type { Content, ListCopy } from '../content/types.ts';
import { CommandButton } from './CommandButton.tsx';
import { Empty } from './screens.tsx';
import { Rows } from './tabScreens.tsx';

/**
 * A list screen's frame (reference/html/services-list.html, clients-list.html):
 * the intro naming the list, the list, then the footnote, from lists.md with
 * `{count}` filled in. With nothing to list, its empty line instead.
 */
function ListScreen({
  name,
  copy,
  count,
  list,
}: {
  name: string;
  copy: ListCopy | undefined;
  count: number;
  /** The list, named by the intro (or by the command, without lists.md). */
  list: (label: string, hideLabel: boolean) => ReactNode;
}) {
  const fill = (text: string) => text.replaceAll('{count}', String(count));
  if (count === 0)
    return copy ? <p className="muted">{fill(copy.empty)}</p> : <Empty command={name} />;
  return (
    <div className="list-screen spaced">
      {list(copy ? fill(copy.intro) : name, !copy)}
      {copy && <p className="muted footnote">{fill(copy.footnote)}</p>}
    </div>
  );
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** `services`: each service's name and one line. */
export function ServicesList({ content }: { content: Content }) {
  const id = useId();
  return (
    <ListScreen
      name="services"
      copy={content.lists?.services}
      count={content.services.length}
      list={(label, hideLabel) => (
        <div className="rows-block">
          {!hideLabel && (
            <p className="muted" id={id}>
              {label}
            </p>
          )}
          <ul
            className="rows services-list"
            aria-labelledby={hideLabel ? undefined : id}
            aria-label={hideLabel ? label : undefined}
          >
            {content.services.map((service) => (
              <li key={service.slug}>
                <CommandButton command={`services ${service.slug}`} className="row">
                  <span className="row-title accent strong">{service.name}</span>
                  <span className="visually-hidden">, </span>
                  <span className="row-detail strong">{service.summary}</span>
                </CommandButton>
              </li>
            ))}
          </ul>
        </div>
      )}
    />
  );
}

/** `clients`: numbered rows of name, sector, project count and years. */
export function ClientsList({ content }: { content: Content }) {
  return (
    <ListScreen
      name="clients"
      copy={content.lists?.clients}
      count={content.clients.length}
      list={(label, hideLabel) => (
        <Rows
          label={label}
          hideLabel={hideLabel}
          rows={content.clients.map((client) => ({
            key: client.slug,
            command: `clients ${client.slug}`,
            title: client.name,
            detail: client.sector,
            count: plural(client.projects.length, 'project'),
            year: client.years,
          }))}
        />
      )}
    />
  );
}

/** `writing`: numbered rows of title, summary and date. */
export function WritingList({ content }: { content: Content }) {
  return (
    <ListScreen
      name="writing"
      copy={content.lists?.writing}
      count={content.articles.length}
      list={(label, hideLabel) => (
        <Rows
          label={label}
          hideLabel={hideLabel}
          rows={content.articles.map((article) => ({
            key: article.slug,
            command: `writing ${article.slug}`,
            title: article.title,
            detail: article.summary,
            year: article.date,
          }))}
        />
      )}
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
  const file = path.slice(1);
  return (
    <p>
      Downloading{' '}
      <a ref={link} href={path} download>
        {file}
      </a>
      .
    </p>
  );
}
