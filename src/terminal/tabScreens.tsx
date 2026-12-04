import { Fragment, useId, type ReactNode } from 'react';
import type { Article, Client, Content, Project, Service } from '../content/types.ts';
import { CommandButton } from './CommandButton.tsx';
import { Prose } from './screens.tsx';

export interface Row {
  key: string;
  /** What tapping the row runs. */
  command: string;
  title: string;
  detail: string;
  /** A client's project count, in its own column (reference/html/clients-list.html). */
  count?: string;
  year: string;
}

/**
 * A labelled, numbered list (the reference's project rows). The label is shown
 * above the list unless `hideLabel` is set, when it only names the list.
 */
export function Rows({
  label,
  rows,
  hideLabel = false,
}: {
  label: string;
  rows: Row[];
  hideLabel?: boolean;
}) {
  const id = useId();
  const counted = rows.some((row) => row.count !== undefined);
  return (
    <div className="rows-block">
      {!hideLabel && (
        <p className="muted" id={id}>
          {label}
        </p>
      )}
      <ol
        className={counted ? 'rows counted' : 'rows'}
        aria-labelledby={hideLabel ? undefined : id}
        aria-label={hideLabel ? label : undefined}
      >
        {rows.map((row, i) => (
          <li key={row.key}>
            <CommandButton command={row.command} className="row">
              {/* Hidden separators give the row a readable name: "1, Title, Acme, 2024". */}
              <span className="row-number accent strong">{i + 1}</span>
              <span className="visually-hidden">, </span>
              <span className="row-title strong">{row.title}</span>
              <span className="visually-hidden">, </span>
              <span className="row-detail muted">{row.detail}</span>
              <span className="visually-hidden">, </span>
              {row.count !== undefined && (
                <>
                  <span className="row-count muted">{row.count}</span>
                  <span className="visually-hidden">, </span>
                </>
              )}
              <span className="row-year muted">{row.year}</span>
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

/** `nodes` with `separator` between them, leaving out empty ones. */
function joined(nodes: ReactNode[], separator: string) {
  return nodes
    .filter((node) => node !== '' && node != null && node !== false)
    .map((node, i) => (
      <Fragment key={i}>
        {i > 0 && separator}
        {node}
      </Fragment>
    ));
}

/** A details line: fields joined by ` · `, leaving out empty ones. */
function Details({ fields }: { fields: ReactNode[] }) {
  return <p className="muted details">{joined(fields, ' · ')}</p>;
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
            project.services.length > 0 && (
              <span>
                {joined(
                  project.services.map((service) => (
                    <CommandButton command={`services ${service}`}>{service}</CommandButton>
                  )),
                  ', ',
                )}
              </span>
            ),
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
