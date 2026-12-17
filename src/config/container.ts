import { RecordClickUseCase } from '../application/click/record-click.use-case';
import { ResolveRedirectUseCase } from '../application/link/resolve-redirect.use-case';
import { SystemClock } from '../infrastructure/clock/system-clock';
import { Sha256VisitorIdGenerator } from '../infrastructure/crypto/sha256-visitor-id.generator';
import { D1ClickRepository } from '../infrastructure/persistence/d1/d1-click.repository';
import { D1LinkRepository } from '../infrastructure/persistence/d1/d1-link.repository';
import { UaParserJsUserAgentParser } from '../infrastructure/user-agent/ua-parser-js.user-agent-parser';
import type { Container } from './types/container.types';
import type { Env } from './types/env.types';

/** Salt used when VISITOR_ID_SALT is not set, which is only acceptable in development. */
export const DEVELOPMENT_VISITOR_ID_SALT = 'slugger-local-development';

/**
 * Composition root: the only place that knows which adapter implements each port.
 *
 * @param env - Worker bindings.
 * @returns The wired use cases.
 */
export function buildContainer(env: Env): Container {
  const clock = new SystemClock();
  return {
    resolveRedirect: new ResolveRedirectUseCase(
      new D1LinkRepository(env.DB),
      clock,
    ),
    recordClick: new RecordClickUseCase(
      new D1ClickRepository(env.DB),
      new UaParserJsUserAgentParser(),
      new Sha256VisitorIdGenerator(
        env.VISITOR_ID_SALT ?? DEVELOPMENT_VISITOR_ID_SALT,
      ),
      clock,
    ),
  };
}
