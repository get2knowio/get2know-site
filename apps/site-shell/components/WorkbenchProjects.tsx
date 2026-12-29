/**
 * "From the Workbench" section — lighter display for side-quest projects
 * These are tools and experiments that emerged from building the Gang of Four.
 */
import { ButtonLink } from '@/components/ui/ButtonLink';
import { Card } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { getCmsProjectCards } from '@/lib/cms/view-models';

export async function WorkbenchProjects() {
  const sideQuests = await getCmsProjectCards({ tier: 'side-quest', maxTags: 4 });

  if (sideQuests.length === 0) return null;

  return (
    <section id="workbench" className="site-section" aria-labelledby="workbench-heading">
      <SectionHeading
        id="workbench-heading"
        title="From the Workbench"
        lead="Tools and experiments that emerged from building the Gang of Four."
      />
      <div className="site-grid site-grid-3">
        {sideQuests.map((card) => (
          <Card key={card.slug} href={card.href} title={card.name} text={card.summary} tags={card.tags} />
        ))}
      </div>
      <p className="site-more">
        <ButtonLink href="/projects" variant="quiet" arrow>
          All projects
        </ButtonLink>
      </p>
    </section>
  );
}
