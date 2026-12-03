import { Fragment, useId, type ReactNode } from 'react';
import type { Article, Client, Content, Project, Service } from '../content/types.ts';
import { CommandButton } from './CommandButton.tsx';
import { Prose } from './screens.tsx';

interface Row {
  key: string;
  /** What tapping the row runs. */
  command: string;
  title: string;
  detail: string;
  year: string;
}

/** A labelled, numbered list of projects (the reference's project rows). */
function Rows({ label, rows }: { label: string; rows: Row[] }) {
  const id = useId();
  return (
    <div className="rows-block">
      <p className="muted" id={id}>
        {label}
      </p>
      <ol className="rows" aria-labelledby={id}>
        {rows.map((row, i) => (
          <li key={row.key}>
            <CommandButton command={row.command} className="row">
              <span className="accent strong">{i + 1}</span>
              <span className="strong">{row.title}</span>
              <span className="muted">{row.detail}</span>
              <span className="muted">{row.year}</span>
            </CommandButton>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** A project row; the detail column is its services unless given. */
const row = (project: Project, detail = project.services.join(', ')): Row => ({
  key: `${project.client}/${project.slug}`,
  command: `clients ${project.client}/${project.slug}`,
  title: project.title,
  detail,
  year: project.year,
});

/** A details line, leaving out empty fields. */
function Details({ fields }: { fields: ReactNode[] }) {
  const shown = fields.filter((field) => field !== '');
  return (
    <p className="muted details">
      {shown.map((field, i) => (
        <Fragment key={i}>
          {i > 0 && ' · '}
          {field}
        </Fragment>
      ))}
    </p>
  );
}

/** One service and the projects tagged with it, across every client (reference/html/service.html). */
export function ServiceScreen({ service, content }: { service: Service; content: Content }) {
  const tagged = content.clients.flatMap((client) =>
    client.projects
      .filter((project) => project.services.includes(service.slug))
      .map((project) => row(project, client.name)),
  );
  return (
    <div className="case spaced">
      <div className="heading-group">
        <h2 className="title">{service.name}</h2>
        <Prose html={service.html} />
      </div>
      {tagged.length > 0 ? (
        <Rows label={`projects tagged ${service.name}`} rows={tagged} />
      ) : (
        <p className="muted">No projects tagged {service.name} yet.</p>
      )}
    </div>
  );
}

/** One client, their details, optional ASCII logo and projects (reference/html/client.html). */
export function ClientScreen({ client }: { client: Client }) {
  return (
    <div className="case spaced">
      <div className="client-head">
        <div className="heading-group">
          <h2 className="title">{client.name}</h2>
          <Details fields={[client.sector, client.years, client.role]} />
          <Prose html={client.html} />
        </div>
        {client.logo && (
          <pre className="logo" role="img" aria-label={`${client.name} logo`}>
            {client.logo}
          </pre>
        )}
      </div>
      {client.projects.length > 0 ? (
        <Rows label="projects" rows={client.projects.map((p) => row(p))} />
      ) : (
        <p className="muted">No projects listed yet.</p>
      )}
    </div>
  );
}

const sections = [
  ['the problem', 'problem'],
  ['what I did', 'whatIDid'],
  ['the outcome', 'outcome'],
] as const;

/** A project's case study (reference/html/project.html). */
export function ProjectScreen({ project, client }: { project: Project; client: Client }) {
  const others = client.projects.filter((other) => other.slug !== project.slug);
  return (
    <div className="case spaced">
      <div className="heading-group">
        <h2 className="title">{project.title}</h2>
        <Details
          fields={[
            <CommandButton command={`clients ${client.slug}`}>{client.name}</CommandButton>,
            <span>
              {project.services.map((service, i) => (
                <Fragment key={service}>
                  {i > 0 && ', '}
                  <CommandButton command={`services ${service}`}>{service}</CommandButton>
                </Fragment>
              ))}
            </span>,
            project.year,
            project.role,
          ]}
        />
      </div>
      {sections.map(([heading, key]) => {
        const html = project.sections[key];
        return (
          html && (
            <section className="heading-group" key={key}>
              <h3>{heading}</h3>
              <Prose html={html} />
            </section>
          )
        );
      })}
      {others.length > 0 && (
        <Rows label={`more from ${client.name}`} rows={others.map((p) => row(p))} />
      )}
    </div>
  );
}

/** An article, in the project layout (SPEC §7). */
export function ArticleScreen({ article }: { article: Article }) {
  return (
    <div className="case spaced">
      <div className="heading-group">
        <h2 className="title">{article.title}</h2>
        <p className="muted">{article.date}</p>
      </div>
      <Prose html={article.html} />
    </div>
  );
}
