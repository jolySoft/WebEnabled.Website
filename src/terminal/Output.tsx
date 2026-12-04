import { Fragment } from 'react';
import banner from '../../design_assets/logo/banner.txt?raw';
import type { Content } from '../content/types.ts';
import { commandText } from '../commands/parseCommand.ts';
import { CommandButton } from './CommandButton.tsx';
import { resolve } from '../commands/routes.ts';
import { ContactLinks, Empty, HelpScreen, PageBody, TitledPage } from './screens.tsx';
import { ClientsList, Download, ServicesList, WritingList } from './listScreens.tsx';
import { ArticleScreen, ClientScreen, ProjectScreen, ServiceScreen } from './tabScreens.tsx';
import type { Printed } from './session.ts';

/** What one command prints. Each screen that is built adds a case here. */
export function Output({ command, content }: { command: Printed; content: Content }) {
  if (command.kind === 'show') {
    switch (command.route.screen) {
      case 'home':
        return <Home content={content} />;
      case 'about':
        return content.about ? <TitledPage page={content.about} /> : <Empty command="about" />;
      case 'contact':
        return content.contact?.links.length ? (
          <ContactLinks contact={content.contact} />
        ) : (
          <Empty command="contact" />
        );
      case 'cv':
        return content.cv ? (
          <div className="blocks spaced">
            <PageBody page={content.cv} />
            {content.cvPdf && content.cv.download && (
              <p className="next">
                <CommandButton command="cv --download" />{' '}
                <span className="muted">{content.cv.download}</span>
              </p>
            )}
          </div>
        ) : (
          <Empty command="cv" />
        );
      case 'services':
        return <ServicesList content={content} />;
      case 'clients':
        return <ClientsList content={content} />;
      case 'writing':
        return <WritingList content={content} />;
      case 'service':
      case 'client':
      case 'project':
      case 'article': {
        // A tab screen: its content, or an empty state if it has gone.
        const found = resolve(command.route, content);
        if (found?.kind === 'service')
          return <ServiceScreen service={found.service} content={content} />;
        if (found?.kind === 'client') return <ClientScreen client={found.client} />;
        if (found?.kind === 'project')
          return <ProjectScreen project={found.project} client={found.client} />;
        if (found?.kind === 'article') return <ArticleScreen article={found.article} />;
        return <Empty command={commandText(command)} />;
      }
    }
  }
  if (command.kind === 'unknown') {
    return (
      <p className="message">
        <span className="accent strong">!</span> Unknown command: {command.input}.
        {command.suggestion && (
          <>
            {' '}
            Did you mean <CommandButton command={command.suggestion} />?
          </>
        )}{' '}
        Type <CommandButton command="help" /> for the full list.
      </p>
    );
  }
  if (command.kind === 'back') return null;
  if (command.kind === 'no-history') return <p className="muted">back: nothing to go back to.</p>;
  if (command.kind === 'help') {
    return content.help ? <HelpScreen help={content.help} /> : <Empty command="help" />;
  }
  if (command.kind === 'candidates') {
    return (
      <p className="next">
        {command.list.map((candidate) => (
          <Fragment key={candidate}>
            {' '}
            <CommandButton command={candidate} />
          </Fragment>
        ))}
      </p>
    );
  }
  if (command.kind === 'download') {
    return content.cvPdf ? (
      <Download path={command.path} />
    ) : (
      <Empty command={commandText(command)} />
    );
  }
  if (command.kind === 'no-such-tab') {
    return <p className="muted">tab {command.n}: no such tab.</p>;
  }
  // close, clear and tab change the shell and never print (shell.ts); a new
  // kind that prints fails to type-check here until it has a case above.
  const silent: 'close' | 'clear' | 'tab' = command.kind;
  void silent;
  return null;
}

function Home({ content: { home } }: { content: Content }) {
  return (
    <div className="blocks spaced">
      {/* One element for the whole logo, so it reads as "Web3nabled" (SPEC §10, §12). */}
      <div className="banner" role="img" aria-label="Web3nabled">
        {banner.trimEnd()}
      </div>
      {home && <p className="tagline">{home.tagline}</p>}
      {home && home.commands.length > 0 && (
        <ul className="command-list">
          {home.commands.map(({ command, description }, i) => (
            // Position, not command: home.md may list a command twice.
            <li key={i}>
              <CommandButton command={command} />
              <span>{description}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
