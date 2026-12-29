import { ButtonLink } from '@/components/ui/ButtonLink';
import { Card } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/SectionHeading';
import type { FeaturedProject } from '@/lib/projects/featured';
import { STATUS_LABELS } from '@/lib/projects/status';

const COUNT = ['', 'One', 'Two', 'Three', 'Four'];

/** The cards to show, already narrowed to published projects by the page. */
export function FeaturedProjects({ projects }: { projects: FeaturedProject[] }) {
  if (projects.length === 0) return null;
  const isWholeGang = projects.length === 4;
  return (
    <section id="gang-of-four" className="site-section" aria-labelledby="featured-projects-heading">
      <SectionHeading
        id="featured-projects-heading"
        title={isWholeGang ? 'The Gang of Four' : 'Featured projects'}
        lead={
          projects.length === 1
            ? 'An open source project with its own personality. Click to explore the workshop where ideas come to life.'
            : `${COUNT[projects.length] ?? projects.length} open source projects, each with their own personality. Click to explore the workshops where ideas come to life.`
        }
      />
      <div className="site-grid">
        {projects.map((project) => (
          <Card
            key={project.id}
            href={`/projects/${project.slug}`}
            title={project.name}
            text={project.description}
            meta={STATUS_LABELS[project.status]}
            tags={project.tags}
          />
        ))}
      </div>
      <p className="site-more">
        <ButtonLink href="/projects" variant="quiet" arrow>
          View detailed project documentation
        </ButtonLink>
      </p>
    </section>
  );
}
