import { describe, expect, it } from 'vitest';
import { ExportClicksUseCase } from '../../../src/application/analytics/export-clicks.use-case';
import { GetLinkInsightsUseCase } from '../../../src/application/analytics/get-link-insights.use-case';
import { GetLinkAnalyticsUseCase } from '../../../src/application/analytics/get-link-analytics.use-case';
import { RecordClickUseCase } from '../../../src/application/click/record-click.use-case';
import { CreateLinkUseCase } from '../../../src/application/link/create-link.use-case';
import { DeleteLinkUseCase } from '../../../src/application/link/delete-link.use-case';
import { GetLinkUseCase } from '../../../src/application/link/get-link.use-case';
import { ListLinksUseCase } from '../../../src/application/link/list-links.use-case';
import { ResolveRedirectUseCase } from '../../../src/application/link/resolve-redirect.use-case';
import { SetLinkActiveUseCase } from '../../../src/application/link/set-link-active.use-case';
import { UpdateLinkUseCase } from '../../../src/application/link/update-link.use-case';
import { AuthenticateAdminUseCase } from '../../../src/application/admin/authenticate-admin.use-case';
import { buildContainer } from '../../../src/config/container';
import type { Env } from '../../../src/config/types/env.types';
import { createTestD1 } from '../../support/d1';

describe('buildContainer', () => {
  it('[SUCCESS] wires every use case, with or without a visitor ID salt', () => {
    for (const salt of [undefined, 'secret']) {
      const container = buildContainer({
        DB: createTestD1(),
        VISITOR_ID_SALT: salt,
      });
      expect(container.resolveRedirect).toBeInstanceOf(ResolveRedirectUseCase);
      expect(container.recordClick).toBeInstanceOf(RecordClickUseCase);
      expect(container.listLinks).toBeInstanceOf(ListLinksUseCase);
      expect(container.getLink).toBeInstanceOf(GetLinkUseCase);
      expect(container.getLinkInsights).toBeInstanceOf(GetLinkInsightsUseCase);
      expect(container.exportClicks).toBeInstanceOf(ExportClicksUseCase);
      expect(container.getLinkAnalytics).toBeInstanceOf(
        GetLinkAnalyticsUseCase,
      );
      expect(container.createLink).toBeInstanceOf(CreateLinkUseCase);
      expect(container.updateLink).toBeInstanceOf(UpdateLinkUseCase);
      expect(container.setLinkActive).toBeInstanceOf(SetLinkActiveUseCase);
      expect(container.deleteLink).toBeInstanceOf(DeleteLinkUseCase);
      expect(container.authenticateAdmin).toBeInstanceOf(
        AuthenticateAdminUseCase,
      );
    }
  });
});

describe('admin sign-in wiring', () => {
  /**
   * Asks the wired use case about a request without a token.
   *
   * @param env - Access settings.
   * @returns Who the request is accepted as, if anyone.
   */
  function authenticate(env: Partial<Env>) {
    return buildContainer({
      DB: createTestD1(),
      ...env,
    }).authenticateAdmin.execute();
  }

  it.each([
    [{}],
    [{ ACCESS_TEAM_DOMAIN: 'team.cloudflareaccess.com' }],
    [{ ACCESS_AUD: 'aud' }],
    [{ ACCESS_TEAM_DOMAIN: 'example.com', ACCESS_AUD: 'aud' }],
    [{ ACCESS_TEAM_DOMAIN: 'team.cloudflareaccess.com', ACCESS_AUD: ' ' }],
    [{ ADMIN_AUTH: 'off' }],
  ])('[ERROR] locks the panel for an incomplete setup: %j', async env => {
    expect(await authenticate(env)).toBeUndefined();
  });

  it('[ERROR] verifies Access tokens once configured', async () => {
    expect(
      await authenticate({
        ACCESS_TEAM_DOMAIN: 'team.cloudflareaccess.com',
        ACCESS_AUD: 'aud',
      }),
    ).toBeUndefined();
  });

  it('[SUCCESS] accepts the development admin when sign-in is disabled', async () => {
    expect(await authenticate({ ADMIN_AUTH: 'disabled' })).toEqual({
      email: 'developer@localhost',
      subject: 'local-development',
    });
  });
});
