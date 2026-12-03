import { Fragment } from 'react';
import type { Contact, Page } from '../content/types.ts';
import { CommandButton } from './CommandButton.tsx';

/** Markdown rendered at build time (ADR 0005). */
export function Prose({ html }: { html: string }) {
  return <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />;
}

/** What a screen prints when its content is missing (SPEC §11). */
export function Empty({ command }: { command: string }) {
  return <p className="muted">{command}: nothing here yet.</p>;
}

/** A page with its title, as about shows it (reference/html/about.html). */
export function TitledPage({ page }: { page: Page }) {
  return (
    <div className="page spaced">
      <h2 className="title">{page.title}</h2>
      <Prose html={page.html} />
      {page.next.length > 0 && (
        <p className="next">
          <span className="muted">next</span>
          {page.next.map((command, i) => (
            // Position, not command: a command may be listed twice.
            <Fragment key={i}>
              {' '}
              <CommandButton command={command} />
            </Fragment>
          ))}
        </p>
      )}
    </div>
  );
}

/** A page's body alone, as cv shows it (reference/html/contact-cv-error.html). */
export function PageBody({ page }: { page: Page }) {
  return <Prose html={page.html} />;
}

export function ContactLinks({ contact }: { contact: Contact }) {
  return (
    <dl className="links">
      {contact.links.map(({ label, text, href }, i) => (
        <div key={i}>
          <dt className="muted">{label}</dt>
          <dd>
            <a href={href}>{text}</a>
          </dd>
        </div>
      ))}
    </dl>
  );
}
