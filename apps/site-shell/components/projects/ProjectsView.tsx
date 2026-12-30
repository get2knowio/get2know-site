/** The Projects page (spec 018). */
import { LogoWordsShape } from '@/components/ui/Logo';
import { SectionHeading } from '@/components/ui/SectionHeading';
import type { BandTab } from '@/lib/home/band';
import type { ProjectEntry } from '@/lib/projects/entry';
import type { FamilyGroup, ProjectsList } from '@/lib/projects/list';

import { FamilyFilter, type FilterGroup } from './FamilyFilter';
import { WhatsNextBox } from './ProjectBox';
import { ProjectCard } from './ProjectCard';
import { ProjectRows } from './ProjectRows';

function Family({ family }: { family: FamilyGroup }) {
  const { id, title, intro, cards, rows, rowsTitle } = family;
  return (
    <section id={id} className="site-family" aria-labelledby={`${id}-title`}>
      <div className="site-family__head">
        <h2 id={`${id}-title`} className="display-md">
          {title}
        </h2>
        <p className="body muted">{intro}</p>
      </div>
      {cards.length > 0 ? (
        <div className={`site-project-cards site-project-cards-${cards.length === 2 || cards.length === 4 ? 2 : Math.min(cards.length, 3)}`}>
          {cards.map((project) => (
            <ProjectCard key={project.slug} project={project} />
          ))}
        </div>
      ) : null}
      {rows.length > 0 ? (
        <>
          {rowsTitle ? <h3 className="site-family__more g2k-eyebrow eyebrow">{rowsTitle}</h3> : null}
          <ProjectRows projects={rows} />
        </>
      ) : null}
    </section>
  );
}

function PlainGroup({ id, title, intro, projects }: { id: string; title: string; intro?: string; projects: ProjectEntry[] }) {
  return (
    <section id={id} className="site-family" aria-labelledby={`${id}-title`}>
      <div className="site-family__head site-family__head-plain">
        <h2 id={`${id}-title`} className="display-sm">
          {title}
        </h2>
        {intro ? <p className="body muted">{intro}</p> : null}
      </div>
      <ProjectRows projects={projects} />
    </section>
  );
}

export interface ProjectsViewProps {
  list: ProjectsList;
  whatsNext: BandTab;
}

export function ProjectsView({ list: { families, others, archive }, whatsNext }: ProjectsViewProps) {
  const groups: FilterGroup[] = families.map((family) => ({
    id: family.id,
    label: family.label,
    count: family.cards.length + family.rows.length,
    content: <Family family={family} />,
  }));
  if (others.length > 0) {
    groups.push({
      id: 'more-projects',
      label: null,
      count: others.length,
      content: <PlainGroup id="more-projects" title="More projects" projects={others} />,
    });
  }
  if (archive.length > 0) {
    groups.push({
      id: 'archive',
      label: null,
      count: archive.length,
      content: (
        <PlainGroup
          id="archive"
          title="The archive"
          intro="Retired projects keep their pages and history."
          projects={archive}
        />
      ),
    });
  }
  return (
    <div className="site-page">
      <LogoWordsShape />
      <div className="g2k-container">
        <SectionHeading
          as="h1"
          eyebrow="Projects"
          title="Everything we build."
          lead="Software that keeps you in control, from the command line to the kitchen table."
        />
        <FamilyFilter groups={groups} />
      </div>
      <WhatsNextBox tab={whatsNext} />
    </div>
  );
}
