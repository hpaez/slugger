import { Hono, type Context } from 'hono';
import { LinkValidationError } from '../../../application/link/errors/link-validation.error';
import type { LinkFieldErrors } from '../../../application/link/types/manage-link.types';
import {
  TIMELINE_PERIODS,
  type TimelinePeriod,
} from '../../../application/analytics/types/link-insights.types';
import { LinkNotFoundError } from '../../../domain/shared/errors';
import { clicksCsv } from './clicks-csv';
import {
  EMPTY_LINK_FORM,
  linkFormValues,
  noticeHref,
  readLinkForm,
  toLinkInput,
  type LinkFormValues,
} from './link-form';
import type { AdminEnv } from './types/admin.types';
import { DeleteLinkPage } from './views/pages/delete-link.page';
import { LinkFormPage } from './views/pages/link-form.page';
import { LinkStatsPage } from './views/pages/link-stats.page';
import { NotFoundPage } from './views/pages/not-found.page';
import { pageProps, renderPage } from './views/render';

/** Route pattern for a link's numeric identifier. */
const ID = ':id{[0-9]{1,15}}';

/**
 * Reads the link identifier from the path.
 *
 * @param c - Request context.
 * @returns The identifier.
 */
function linkId(c: Context<AdminEnv>): number {
  return Number(c.req.param('id'));
}

/**
 * Reads the chart period from the query string.
 *
 * @param period - Raw `period` parameter.
 * @returns The period; the last 30 days unless another valid one was asked for.
 */
export function parseTimelinePeriod(period?: string): TimelinePeriod {
  return (TIMELINE_PERIODS as readonly (string | undefined)[]).includes(period)
    ? (period as TimelinePeriod)
    : '30d';
}

/**
 * Names the export file after the link. Slugs only hold letters, digits, `-` and `_`, so the
 * name is safe in a header.
 *
 * @param slug - The link's slug.
 * @returns The file name, e.g. `promo-clicks.csv`.
 */
export function csvFileName(slug: string): string {
  return `${slug}-clicks.csv`;
}

/** What the create or edit form shows. */
interface FormState {
  /** `create` or `edit`. */
  mode: 'create' | 'edit';
  /** Where the form posts. */
  action: string;
  /** Field values. */
  values: LinkFormValues;
  /** Field errors, if the form was rejected. */
  errors?: LinkFieldErrors;
}

/**
 * Shows the create or edit form, optionally with errors.
 *
 * @param c - Request context.
 * @param form - Mode, action, values and errors.
 * @returns The HTML response; 422 when there are errors.
 */
function renderForm(c: Context<AdminEnv>, form: FormState) {
  const props = pageProps(c);
  const errors = form.errors ?? {};
  const title =
    form.mode === 'create'
      ? props.t('form.create.title')
      : props.t('form.edit.title', { slug: form.values.slug });
  return renderPage(
    c,
    title,
    <LinkFormPage
      {...props}
      {...form}
      errors={errors}
      csrfToken={c.var.csrfToken}
      shortHost={new URL(c.req.url).host}
    />,
    Object.keys(errors).length > 0 ? 422 : 200,
  );
}

/**
 * Turns the errors use cases report into responses: a missing link is a 404 page.
 *
 * @param c - Request context.
 * @param error - What was thrown.
 * @returns The response for a known error.
 * @throws The error itself when it is not a known one.
 */
function notFound(c: Context<AdminEnv>, error: unknown) {
  if (error instanceof LinkNotFoundError) {
    const props = pageProps(c);
    return renderPage(
      c,
      props.t('notFound.title'),
      <NotFoundPage {...props} />,
      404,
    );
  }
  throw error;
}

/**
 * Routes that show, create, edit, pause, resume and delete links, mounted at `/admin/links`.
 * Every change is a POST protected against CSRF and answers with a redirect (303), so
 * reloading the next page never repeats it.
 */
export const linkManagementRoutes = new Hono<AdminEnv>()
  .get('/new', c =>
    renderForm(c, {
      mode: 'create',
      action: '/admin/links',
      values: EMPTY_LINK_FORM,
    }),
  )
  .post('/', async c => {
    const values = readLinkForm(await c.req.parseBody());
    const input = toLinkInput(values, pageProps(c).timeZone);
    try {
      const link = await c.var.container.createLink.execute(input);
      return c.redirect(noticeHref('created', link.slug.value), 303);
    } catch (error) {
      if (error instanceof LinkValidationError) {
        return renderForm(c, {
          mode: 'create',
          action: '/admin/links',
          values,
          errors: error.fields,
        });
      }
      throw error;
    }
  })
  .get(`/${ID}`, async c => {
    try {
      const id = linkId(c);
      const analytics = await c.var.container.getLinkAnalytics.execute(id);
      const insights = await c.var.container.getLinkInsights.execute(
        id,
        parseTimelinePeriod(c.req.query('period')),
      );
      const props = pageProps(c);
      return renderPage(
        c,
        props.t('stats.title', { slug: analytics.link.slug.value }),
        <LinkStatsPage
          {...props}
          analytics={analytics}
          insights={insights}
          shortHost={new URL(c.req.url).host}
          csrfToken={c.var.csrfToken}
        />,
      );
    } catch (error) {
      return notFound(c, error);
    }
  })
  .get(`/${ID}/clicks.csv`, async c => {
    try {
      const link = await c.var.container.getLink.execute(linkId(c));
      const pages = c.var.container.exportClicks.execute(link.id);
      return c.body(clicksCsv(pages), 200, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${csvFileName(link.slug.value)}"`,
      });
    } catch (error) {
      return notFound(c, error);
    }
  })
  .get(`/${ID}/edit`, async c => {
    try {
      const link = await c.var.container.getLink.execute(linkId(c));
      return renderForm(c, {
        mode: 'edit',
        action: `/admin/links/${link.id.toString()}`,
        values: linkFormValues(link, pageProps(c).timeZone),
      });
    } catch (error) {
      return notFound(c, error);
    }
  })
  .post(`/${ID}`, async c => {
    const id = linkId(c);
    const values = readLinkForm(await c.req.parseBody());
    try {
      const link = await c.var.container.updateLink.execute(
        id,
        toLinkInput(values, pageProps(c).timeZone),
      );
      return c.redirect(noticeHref('updated', link.slug.value), 303);
    } catch (error) {
      if (error instanceof LinkValidationError) {
        const current = await c.var.container.getLink.execute(id);
        return renderForm(c, {
          mode: 'edit',
          action: `/admin/links/${id.toString()}`,
          values: { ...values, slug: current.slug.value },
          errors: error.fields,
        });
      }
      return notFound(c, error);
    }
  })
  .post(`/${ID}/pause`, async c => {
    try {
      const link = await c.var.container.setLinkActive.execute(
        linkId(c),
        false,
      );
      return c.redirect(noticeHref('paused', link.slug.value), 303);
    } catch (error) {
      return notFound(c, error);
    }
  })
  .post(`/${ID}/resume`, async c => {
    try {
      const link = await c.var.container.setLinkActive.execute(linkId(c), true);
      return c.redirect(noticeHref('resumed', link.slug.value), 303);
    } catch (error) {
      return notFound(c, error);
    }
  })
  .get(`/${ID}/delete`, async c => {
    try {
      const link = await c.var.container.getLink.execute(linkId(c));
      const props = pageProps(c);
      return renderPage(
        c,
        props.t('delete.title', { slug: link.slug.value }),
        <DeleteLinkPage
          {...props}
          id={link.id}
          slug={link.slug.value}
          csrfToken={c.var.csrfToken}
        />,
      );
    } catch (error) {
      return notFound(c, error);
    }
  })
  .post(`/${ID}/delete`, async c => {
    const id = linkId(c);
    try {
      const link = await c.var.container.getLink.execute(id);
      await c.var.container.deleteLink.execute(id);
      return c.redirect(noticeHref('deleted', link.slug.value), 303);
    } catch (error) {
      return notFound(c, error);
    }
  });
