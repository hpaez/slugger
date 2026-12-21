import { raw } from 'hono/html';
import type { Profile } from '../../../../config/types/profile.types';
import { LOCALES } from '../../../i18n/locale-negotiation';
import type { Locale, Translator } from '../../../i18n/types/i18n.types';
import { ArrowIcon, Icon } from './icons';

/** What the personal page shows. */
export interface HomePageProps {
  /** The site owner. */
  profile: Profile;
  /** Language of the page. */
  locale: Locale;
  /** Language served at `/`; the others add `?lang=`. */
  defaultLocale: Locale;
  /** Translator bound to that language. */
  t: Translator;
  /** Host of this site, e.g. `hpaez.link`, shown in every short link. */
  host: string;
}

/**
 * The owner's personal page: who they are, what they work with, their links and featured
 * projects. Every link is a short link on this site, so visits are counted.
 *
 * @param props - See {@link HomePageProps}.
 * @returns The full HTML document.
 */
export function HomePage({
  profile,
  locale,
  defaultLocale,
  t,
  host,
}: HomePageProps) {
  const locales = [
    defaultLocale,
    ...LOCALES.filter(code => code !== defaultLocale),
  ];
  const pathFor = (code: Locale) =>
    code === defaultLocale ? '/' : `/?lang=${code}`;
  const headline = profile.headline[locale];
  const bio = profile.bio[locale];
  return (
    <>
      {raw('<!DOCTYPE html>')}
      <html lang={locale}>
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <meta name="color-scheme" content="light dark" />
          <title>{`${profile.name} · ${headline}`}</title>
          <meta name="description" content={bio} />
          <meta property="og:type" content="profile" />
          <meta property="og:title" content={profile.name} />
          <meta property="og:description" content={bio} />
          <meta
            property="og:url"
            content={`https://${host}${pathFor(locale)}`}
          />
          <link rel="canonical" href={`https://${host}${pathFor(locale)}`} />
          {LOCALES.map(code => (
            <link
              rel="alternate"
              hreflang={code}
              href={`https://${host}${pathFor(code)}`}
            />
          ))}
          <link rel="icon" href="/favicon.ico" sizes="48x48" />
          <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
          <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
          <link rel="stylesheet" href="/assets/home.css" />
        </head>
        <body>
          <main class="page">
            <header class="intro">
              <div class="avatar" aria-hidden="true">
                {profile.initials}
              </div>
              <h1>{profile.name}</h1>
              <p class="headline">{headline}</p>
              <p class="bio">{bio}</p>
            </header>

            <section aria-labelledby="skills">
              <h2 id="skills">{t('home.skills')}</h2>
              <dl class="skill-groups">
                {profile.skills.map(group => (
                  <div class="skill-group">
                    <dt>{group.title[locale]}</dt>
                    <dd>
                      <ul class="skills">
                        {group.skills.map(skill => (
                          <li>{skill}</li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                ))}
              </dl>
            </section>

            <section aria-labelledby="links">
              <h2 id="links">{t('home.links')}</h2>
              <ul class="links">
                {profile.links.map(link => (
                  <li>
                    <a class="link" href={`/${link.slug}`}>
                      <Icon name={link.icon} />
                      <span class="link-label">{link.label}</span>
                      <span class="link-url">{`${host}/${link.slug}`}</span>
                      <ArrowIcon />
                    </a>
                  </li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="projects">
              <h2 id="projects">{t('home.projects')}</h2>
              <ul class="projects">
                {profile.projects.map(project => (
                  <li>
                    <a class="project" href={`/${project.slug}`}>
                      <span class="project-head">
                        <span class="project-name">{project.name}</span>
                        <ArrowIcon />
                      </span>
                      <span class="project-description">
                        {project.description[locale]}
                      </span>
                      <span class="link-url">{`${host}/${project.slug}`}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          </main>
          <footer class="footer">
            <img src="/favicon.svg" alt="" width="20" height="20" />
            <span>{t('home.builtWith', { app: t('app.name') })}</span>
            <nav class="language" aria-label={t('home.language')}>
              {locales.map(code => (
                <a
                  href={pathFor(code)}
                  hreflang={code}
                  lang={code}
                  aria-current={code === locale ? 'true' : undefined}
                >
                  {code.toUpperCase()}
                </a>
              ))}
            </nav>
          </footer>
        </body>
      </html>
    </>
  );
}
