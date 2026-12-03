import banner from '../../design_assets/logo/banner.txt?raw';
import type { Content } from '../content/types.ts';
import type { Output as OutputModel } from './session.ts';

/** What one command printed. */
export function Output({ output, content }: { output: OutputModel; content: Content }) {
  switch (output.kind) {
    case 'home':
      return <Home content={content} />;
    case 'unknown':
      return (
        <p className="message">
          <span className="accent strong">!</span> Unknown command: {output.input}.
          {output.suggestion && (
            <>
              {' '}
              Did you mean <span className="command">{output.suggestion}</span>?
            </>
          )}{' '}
          Type <span className="command">help</span> for the full list.
        </p>
      );
    case 'unavailable':
      return <p className="muted">{output.command}: not available yet.</p>;
  }
}

function Home({ content: { home } }: { content: Content }) {
  return (
    <>
      {/* One element for the whole logo, so it reads as "Web3nabled" (SPEC §10, §12). */}
      <div className="banner" role="img" aria-label="Web3nabled">
        {banner.trimEnd()}
      </div>
      {home && <p className="tagline">{home.tagline}</p>}
      {home && home.commands.length > 0 && (
        <ul className="command-list">
          {home.commands.map(({ command, description }) => (
            <li key={command}>
              <span className="command">{command}</span>
              <span>{description}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
