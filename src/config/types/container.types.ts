import type { AuthenticateAdminUseCase } from '../../application/admin/authenticate-admin.use-case';
import type { ExportClicksUseCase } from '../../application/analytics/export-clicks.use-case';
import type { GetLinkInsightsUseCase } from '../../application/analytics/get-link-insights.use-case';
import type { GetLinkAnalyticsUseCase } from '../../application/analytics/get-link-analytics.use-case';
import type { RecordClickUseCase } from '../../application/click/record-click.use-case';
import type { CreateLinkUseCase } from '../../application/link/create-link.use-case';
import type { DeleteLinkUseCase } from '../../application/link/delete-link.use-case';
import type { GetLinkUseCase } from '../../application/link/get-link.use-case';
import type { SetLinkActiveUseCase } from '../../application/link/set-link-active.use-case';
import type { UpdateLinkUseCase } from '../../application/link/update-link.use-case';
import type { ListLinksUseCase } from '../../application/link/list-links.use-case';
import type { ResolveRedirectUseCase } from '../../application/link/resolve-redirect.use-case';
import type { FeatureFlag } from '../feature-flags';

/** The use cases the delivery adapters can call, already wired to their adapters. */
export interface Container {
  /** Finds where a slug redirects. */
  resolveRedirect: ResolveRedirectUseCase;
  /** Stores a click. */
  recordClick: RecordClickUseCase;
  /** Lists links with their click counts for the admin panel. */
  listLinks: ListLinksUseCase;
  /** Loads one link. */
  getLink: GetLinkUseCase;
  /** A link's clicks in every analytics window. */
  getLinkAnalytics: GetLinkAnalyticsUseCase;
  /** A link's breakdowns, clicks over time and latest clicks. */
  getLinkInsights: GetLinkInsightsUseCase;
  /** Every click of a link, in pages, for the CSV export. */
  exportClicks: ExportClicksUseCase;
  /** Creates a link. */
  createLink: CreateLinkUseCase;
  /** Changes a link's destination, title or expiry. */
  updateLink: UpdateLinkUseCase;
  /** Pauses or resumes a link. */
  setLinkActive: SetLinkActiveUseCase;
  /** Deletes a link and its clicks. */
  deleteLink: DeleteLinkUseCase;
  /** Checks who is signed in to the admin panel. */
  authenticateAdmin: AuthenticateAdminUseCase;
  /** Unfinished features that are turned on; none by default. */
  features: ReadonlySet<FeatureFlag>;
}
