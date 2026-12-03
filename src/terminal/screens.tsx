import { Fragment } from 'react';
import type { Contact, Page } from '../content/types.ts';

/** Markdown rendered at build time (ADR 0005). */
function Prose({ html }: { html: string }) {
  return <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />;
}

/** What a screen prints when its content file is missing (SPEC §11). */
export function Empty({ command }: { command: string }) {
  return <p className="muted">{command}: nothing here yet.</p>;
}

export function About({ about }: { about: Page | undefined }) {
  if (!about) return <Empty command="about" />;
  return (
    <div className="blocks">
      <h1 className="title">{about.title}</h1>
      <Prose html={about.html} />
      {about.next.length > 0 && (
        <p className="next">
          <span className="muted">next</span>
          {about.next.map((command) => (
            <Fragment key={command}>
              {' '}
              <span className="command">{command}</span>
            </Fragment>
          ))}
        </p>
      )}
    </div>
  );
}

export function ContactLinks({ contact }: { contact: Contact | undefined }) {
  if (!contact) return <Empty command="contact" />;
  return (
    <dl className="links">
      {contact.links.map(({ label, text, href }) => (
        <div key={label}>
          <dt className="muted">{label}</dt>
          <dd>
            <a href={href}>{text}</a>
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function Cv({ cv }: { cv: Page | undefined }) {
  return cv ? <Prose html={cv.html} /> : <Empty command="cv" />;
}
