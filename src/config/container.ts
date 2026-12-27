import { AuthenticateAdminUseCase } from '../application/admin/authenticate-admin.use-case';
import { ExportClicksUseCase } from '../application/analytics/export-clicks.use-case';
import { GetLinkInsightsUseCase } from '../application/analytics/get-link-insights.use-case';
import { GetLinkAnalyticsUseCase } from '../application/analytics/get-link-analytics.use-case';
import type { AccessTokenVerifier } from '../application/ports/access-token-verifier';
import { RecordClickUseCase } from '../application/click/record-click.use-case';
import { CreateLinkUseCase } from '../application/link/create-link.use-case';
import { DeleteLinkUseCase } from '../application/link/delete-link.use-case';
import { GetLinkUseCase } from '../application/link/get-link.use-case';
import { SetLinkActiveUseCase } from '../application/link/set-link-active.use-case';
import { UpdateLinkUseCase } from '../application/link/update-link.use-case';
import { ListLinksUseCase } from '../application/link/list-links.use-case';
import { ResolveRedirectUseCase } from '../application/link/resolve-redirect.use-case';
import {
  accessIssuer,
  accessTeamKeys,
} from '../infrastructure/auth/access-team';
import { DevelopmentAccessTokenVerifier } from '../infrastructure/auth/development-access-token.verifier';
import { JoseAccessTokenVerifier } from '../infrastructure/auth/jose-access-token.verifier';
import { RejectingAccessTokenVerifier } from '../infrastructure/auth/rejecting-access-token.verifier';
import { SystemClock } from '../infrastructure/clock/system-clock';
import { RandomSlugGenerator } from '../infrastructure/crypto/random-slug.generator';
import { Sha256VisitorIdGenerator } from '../infrastructure/crypto/sha256-visitor-id.generator';
import { D1ClickInsightsQuery } from '../infrastructure/persistence/d1/d1-click-insights.query';
import { D1ClickCountQuery } from '../infrastructure/persistence/d1/d1-click-count.query';
import { D1ClickRepository } from '../infrastructure/persistence/d1/d1-click.repository';
import { D1LinkListQuery } from '../infrastructure/persistence/d1/d1-link-list.query';
import { D1LinkRepository } from '../infrastructure/persistence/d1/d1-link.repository';
import { CloudflareClickLimiter } from '../infrastructure/rate-limit/cloudflare-click.limiter';
import { UnlimitedClickLimiter } from '../infrastructure/rate-limit/unlimited-click.limiter';
import { UaParserJsUserAgentParser } from '../infrastructure/user-agent/ua-parser-js.user-agent-parser';
import { enabledFeatures } from './feature-flags';
import type { Container } from './types/container.types';
import type { Env } from './types/env.types';

/** Salt used when VISITOR_ID_SALT is not set, which is only acceptable in development. */
export const DEVELOPMENT_VISITOR_ID_SALT = 'slugger-local-development';

/** Value of `ADMIN_AUTH` that turns sign-in off for local development. */
export const ADMIN_AUTH_DISABLED = 'disabled';

/**
 * Picks how admin sign-in tokens are checked. Without a complete Access configuration
 * every token is refused, so a missing setting never leaves the panel open.
 *
 * @param env - Worker bindings.
 * @returns The token verifier.
 */
function accessTokenVerifier(env: Env): AccessTokenVerifier {
  if (env.ADMIN_AUTH === ADMIN_AUTH_DISABLED) {
    return new DevelopmentAccessTokenVerifier();
  }
  const issuer = accessIssuer(env.ACCESS_TEAM_DOMAIN);
  const audience = env.ACCESS_AUD?.trim();
  if (!issuer || !audience) {
    return new RejectingAccessTokenVerifier();
  }
  return new JoseAccessTokenVerifier({
    issuer,
    audience,
    keys: accessTeamKeys(issuer),
  });
}

/**
 * Composition root: the only place that knows which adapter implements each port.
 *
 * @param env - Worker bindings.
 * @returns The wired use cases.
 */
export function buildContainer(env: Env): Container {
  const clock = new SystemClock();
  const links = new D1LinkRepository(env.DB);
  const clickInsights = new D1ClickInsightsQuery(env.DB);
  return {
    resolveRedirect: new ResolveRedirectUseCase(links, clock),
    recordClick: new RecordClickUseCase(
      new D1ClickRepository(env.DB),
      new UaParserJsUserAgentParser(),
      new Sha256VisitorIdGenerator(
        env.VISITOR_ID_SALT ?? DEVELOPMENT_VISITOR_ID_SALT,
      ),
      clock,
      env.CLICK_RATE_LIMITER
        ? new CloudflareClickLimiter(env.CLICK_RATE_LIMITER)
        : new UnlimitedClickLimiter(),
    ),
    listLinks: new ListLinksUseCase(new D1LinkListQuery(env.DB), clock),
    getLink: new GetLinkUseCase(links),
    getLinkAnalytics: new GetLinkAnalyticsUseCase(
      links,
      new D1ClickCountQuery(env.DB),
      clock,
    ),
    getLinkInsights: new GetLinkInsightsUseCase(clickInsights),
    exportClicks: new ExportClicksUseCase(clickInsights),
    createLink: new CreateLinkUseCase(links, new RandomSlugGenerator(), clock),
    updateLink: new UpdateLinkUseCase(links, clock),
    setLinkActive: new SetLinkActiveUseCase(links, clock),
    deleteLink: new DeleteLinkUseCase(links),
    authenticateAdmin: new AuthenticateAdminUseCase(accessTokenVerifier(env)),
    features: enabledFeatures(env),
  };
}
