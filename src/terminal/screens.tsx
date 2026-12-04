import { Fragment } from 'react';
import { builtins, helpRows } from '../commands/help.ts';
import type { Contact, Help, Page } from '../content/types.ts';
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

/**
 * A command in the help table: tappable unless it has a placeholder to fill in,
 * or is a download (that arrives with slice 09b).
 */
function HelpCommand({ command, tappable = true }: { command: string; tappable?: boolean }) {
  return tappable && !command.includes('<') ? <CommandButton command={command} /> : command;
}

/** `help`: every command, then the built-ins and keys (reference/html/command-set.html). */
export function HelpScreen({ help }: { help: Help }) {
  return (
    <div className="help">
      <table className="help-table">
        <thead>
          <tr>
            <th scope="col">command</th>
            <th scope="col">shows</th>
            <th scope="col" className="wide-only">
              url
            </th>
            <th scope="col" className="wide-only">
              where
            </th>
          </tr>
        </thead>
        <tbody>
          {helpRows.map(({ command, url, where }) => (
            <tr key={command}>
              <td className="strong">
                <HelpCommand command={command} tappable={where !== 'file'} />
              </td>
              <td>{help.shows[command]}</td>
              <td className="muted wide-only">{url}</td>
              <td className={`${{ tab: 'accent', file: 'muted', inline: '' }[where]} wide-only`}>
                {where}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <table className="help-table">
        <caption className="muted">built-ins, available on every screen</caption>
        <tbody>
          {builtins.map((command) => (
            <tr key={command}>
              <td className="strong">
                <HelpCommand command={command} />
              </td>
              <td>{help.shows[command]}</td>
            </tr>
          ))}
          <tr>
            <td className="strong">Tab ↑ ↓</td>
            <td>{help.keys}</td>
          </tr>
        </tbody>
      </table>
      <Prose html={help.html} />
    </div>
  );
}
