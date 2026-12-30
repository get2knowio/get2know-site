/**
 * The About page (spec 019), shared by `/about` and its preview. All of its
 * wording is in the CMS except the section names, and what is empty there
 * isn't here.
 */
import { ProjectMarks } from '@/components/projects/ProjectMarks';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { CoverImage } from '@/components/ui/CoverImage';
import { SectionHeading } from '@/components/ui/SectionHeading';
import type { AboutPage } from '@/lib/about/page';
import { groundOf, groundStyle } from '@/lib/design/project-palette';
import { GITHUB_URL } from '@/lib/navigation';

function Belief({ about }: { about: AboutPage }) {
  const { belief, principles } = about;
  return (
    <section className="site-belief g2k-ground" style={groundStyle(groundOf(null))} aria-labelledby="what-we-believe">
      <div className="g2k-container">
        <SectionHeading
          id="what-we-believe"
          size="display-lg"
          {...(belief ? { eyebrow: 'What we believe', title: belief } : { title: 'What we believe' })}
        />
        {principles.length > 0 ? (
          <ol className="site-principles">
            {principles.map(({ title, text }, i) => (
              <li key={title}>
                <span className="meta" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="display-sm">{title}</h3>
                <p className="body">{text}</p>
              </li>
            ))}
          </ol>
        ) : null}
      </div>
    </section>
  );
}

function Families({ families }: Pick<AboutPage, 'families'>) {
  return (
    <section className="g2k-container site-section" aria-labelledby="how-the-studio-works">
      <SectionHeading
        id="how-the-studio-works"
        eyebrow="How the studio works"
        title="One studio, three kinds of work, many independent projects."
        lead="Different audiences, one idea: the people using the software stay in control of it."
      />
      <div className="site-about-families">
        {families.map(({ id, label, title, description, projects }) => (
          <div key={id} className="site-about-family">
            {title ? <p className="g2k-eyebrow eyebrow">{label}</p> : null}
            <h3 className="display-sm">{title ?? label}</h3>
            {description ? <p className="body muted">{description}</p> : null}
            {projects.length > 0 ? <ProjectMarks projects={projects} label={`${label}: projects`} /> : null}
          </div>
        ))}
      </div>
    </section>
  );
}

function Founder({ founder }: { founder: NonNullable<AboutPage['founder']> }) {
  const { name, role, biography, quote, links, portrait } = founder;
  return (
    <section
      id="founder"
      className={`g2k-container site-section site-founder${portrait ? '' : ' site-founder-plain'}`}
      aria-labelledby="founder-name"
    >
      {portrait ? <CoverImage image={portrait} sizes="(min-width: 960px) 400px, 100vw" className="site-founder__portrait" /> : null}
      <div className="site-founder__copy">
        <SectionHeading id="founder-name" eyebrow="Who’s behind it" title={name} />
        {role ? <p className="lead muted">{role}</p> : null}
        {biography ? <p className="body">{biography}</p> : null}
        {quote ? (
          <blockquote>
            <p>“{quote}”</p>
          </blockquote>
        ) : null}
        {links.length > 0 ? (
          <div className="site-about-links">
            {links.map(({ label, url }) => (
              <ButtonLink key={url} href={url}>
                {label}
              </ButtonLink>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}

function Contact({ contact }: { contact: NonNullable<AboutPage['contact']> }) {
  const { heading, text, button } = contact;
  return (
    <section className="g2k-container site-section" aria-labelledby="contact">
      <div className="site-contact">
        <div>
          <h2 id="contact" className="display-sm">
            {heading ?? 'Say hello'}
          </h2>
          {text ? <p className="body muted">{text}</p> : null}
        </div>
        <div className="site-about-links">
          {button ? (
            <ButtonLink href={button.url} variant="primary">
              {button.label}
            </ButtonLink>
          ) : null}
          <ButtonLink href={GITHUB_URL}>get2knowio on GitHub</ButtonLink>
        </div>
      </div>
    </section>
  );
}

export function AboutView({ about }: { about: AboutPage }) {
  const { headline, introduction, belief, principles, families, founder, contact } = about;
  return (
    <div className="site-about">
      <header className="g2k-container site-about__head">
        <p className="g2k-eyebrow eyebrow">About the studio</p>
        <h1 className="display-xl">{headline}</h1>
        {introduction ? <p className="lead muted">{introduction}</p> : null}
      </header>
      {belief || principles.length > 0 ? <Belief about={about} /> : null}
      {families.length > 0 ? <Families families={families} /> : null}
      {founder ? <Founder founder={founder} /> : null}
      {contact ? <Contact contact={contact} /> : null}
    </div>
  );
}
