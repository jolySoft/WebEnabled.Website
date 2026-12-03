import banner from '../../design_assets/logo/banner.txt?raw';
import type { Content } from '../content/types.ts';
import { commandText } from '../commands/parseCommand.ts';
import { ContactLinks, Empty, PageBody, TitledPage } from './screens.tsx';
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
        return content.cv ? <PageBody page={content.cv} /> : <Empty command="cv" />;
      case 'service': {
        const { name } = command.route;
        const service = content.services.find((s) => s.slug === name);
        return service ? (
          <ServiceScreen service={service} content={content} />
        ) : (
          <Empty command={`services ${name}`} />
        );
      }
      case 'client': {
        const { client: slug } = command.route;
        const client = content.clients.find((c) => c.slug === slug);
        return client ? <ClientScreen client={client} /> : <Empty command={`clients ${slug}`} />;
      }
      case 'project': {
        const { client: clientSlug, project: projectSlug } = command.route;
        const client = content.clients.find((c) => c.slug === clientSlug);
        const project = client?.projects.find((p) => p.slug === projectSlug);
        return client && project ? (
          <ProjectScreen project={project} client={client} />
        ) : (
          <Empty command={`clients ${clientSlug}/${projectSlug}`} />
        );
      }
      case 'article': {
        const { slug } = command.route;
        const article = content.articles.find((a) => a.slug === slug);
        return article ? (
          <ArticleScreen article={article} />
        ) : (
          <Empty command={`writing ${slug}`} />
        );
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
            Did you mean <span className="command">{command.suggestion}</span>?
          </>
        )}{' '}
        Type <span className="command">help</span> for the full list.
      </p>
    );
  }
  if (command.kind === 'back') return null;
  if (command.kind === 'no-history') return <p className="muted">back: nothing to go back to.</p>;
  if (command.kind === 'no-such-tab') {
    return <p className="muted">tab {command.n}: no such tab.</p>;
  }
  // Parsed, but its screen arrives in a later slice.
  return <p className="muted">{commandText(command)}: not available yet.</p>;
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
              <span className="command">{command}</span>
              <span>{description}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
