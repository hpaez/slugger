import type { AuthenticateAdminUseCase } from '../../application/admin/authenticate-admin.use-case';
import type { RecordClickUseCase } from '../../application/click/record-click.use-case';
import type { ListLinksUseCase } from '../../application/link/list-links.use-case';
import type { ResolveRedirectUseCase } from '../../application/link/resolve-redirect.use-case';

/** The use cases the delivery adapters can call, already wired to their adapters. */
export interface Container {
  /** Finds where a slug redirects. */
  resolveRedirect: ResolveRedirectUseCase;
  /** Stores a click. */
  recordClick: RecordClickUseCase;
  /** Lists links with their click counts for the admin panel. */
  listLinks: ListLinksUseCase;
  /** Checks who is signed in to the admin panel. */
  authenticateAdmin: AuthenticateAdminUseCase;
}
