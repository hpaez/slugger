import type { ClickRepository } from '../../domain/click/click.repository';
import {
  detectInAppBrowser,
  isBotUserAgent,
  preferredLanguage,
} from '../../domain/click/client-detection';
import { classifyReferrer } from '../../domain/click/referrer-classifier';
import type {
  Click,
  TrafficSource,
} from '../../domain/click/types/click.types';
import type { Clock } from '../ports/clock';
import type { UserAgentParser } from '../ports/user-agent-parser';
import type { VisitorIdGenerator } from '../ports/visitor-id-generator';
import type {
  ClickRequestContext,
  RecordClickInput,
} from './types/record-click.types';

/**
 * Reads the traffic source from the Referer header and the URL's UTM parameters.
 *
 * @param request - Request details.
 * @returns The traffic source of the click.
 */
function readSource(request: ClickRequestContext): TrafficSource {
  const url = new URL(request.url);
  const utm = (name: string) =>
    url.searchParams.get(`utm_${name}`) ?? undefined;
  return {
    ...classifyReferrer(request.referrer),
    utmSource: utm('source'),
    utmMedium: utm('medium'),
    utmCampaign: utm('campaign'),
    utmTerm: utm('term'),
    utmContent: utm('content'),
    queryString: url.search ? url.search.slice(1) : undefined,
  };
}

/** Use case: build a click from a redirect request and store it. */
export class RecordClickUseCase {
  constructor(
    private readonly clicks: ClickRepository,
    private readonly userAgents: UserAgentParser,
    private readonly visitorIds: VisitorIdGenerator,
    private readonly clock: Clock,
  ) {}

  /** Builds the click with every piece of metadata the request carries, then saves it. */
  async execute({
    linkId,
    clickedAt,
    request,
  }: RecordClickInput): Promise<Click> {
    const parsed = this.userAgents.parse(request.userAgent);
    const hintedDevice = request.clientHints.mobile ? 'mobile' : undefined;

    const click: Click = {
      linkId,
      clickedAt: clickedAt ?? this.clock.now(),
      ipAddress: request.ipAddress,
      visitorId: await this.visitorIds.generate(
        request.ipAddress,
        request.userAgent,
      ),
      isBot: isBotUserAgent(request.userAgent),
      geo: request.geo,
      network: request.network,
      source: readSource(request),
      client: {
        userAgent: request.userAgent,
        browserName: parsed.browserName,
        browserVersion: parsed.browserVersion,
        engineName: parsed.engineName,
        osName: parsed.osName ?? request.clientHints.platform,
        osVersion: parsed.osVersion,
        deviceType: parsed.deviceType ?? hintedDevice,
        deviceVendor: parsed.deviceVendor,
        deviceModel: parsed.deviceModel ?? request.clientHints.model,
        inAppBrowser: detectInAppBrowser(request.userAgent),
        acceptLanguage: request.acceptLanguage,
        language: preferredLanguage(request.acceptLanguage),
      },
      privacy: {
        doNotTrack: request.doNotTrack,
        globalPrivacyControl: request.globalPrivacyControl,
      },
    };

    await this.clicks.save(click);
    return click;
  }
}
