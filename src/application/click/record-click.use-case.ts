import type { ClickRepository } from '../../domain/click/click.repository';
import {
  CLICK_TEXT_LIMITS,
  clipText,
} from '../../domain/click/click-text-limits';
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
import type { ClickLimiter } from '../ports/click-limiter';
import type { Clock } from '../ports/clock';
import type { UserAgentParser } from '../ports/user-agent-parser';
import type { VisitorIdGenerator } from '../ports/visitor-id-generator';
import type {
  ClickRequestContext,
  RecordClickInput,
} from './types/record-click.types';

/**
 * Shortens the headers the visitor controls. It runs before anything is derived from them, so
 * the derived fields, such as the referrer host, are bounded too.
 *
 * @param request - Request details.
 * @returns The same details with bounded headers.
 */
function boundHeaders(request: ClickRequestContext): ClickRequestContext {
  const { clientHints } = request;
  return {
    ...request,
    userAgent: clipText(request.userAgent, CLICK_TEXT_LIMITS.userAgent),
    referrer: clipText(request.referrer, CLICK_TEXT_LIMITS.referrer),
    acceptLanguage: clipText(
      request.acceptLanguage,
      CLICK_TEXT_LIMITS.acceptLanguage,
    ),
    clientHints: {
      ...clientHints,
      platform: clipText(clientHints.platform, CLICK_TEXT_LIMITS.clientHint),
      model: clipText(clientHints.model, CLICK_TEXT_LIMITS.clientHint),
    },
  };
}

/**
 * Reads the traffic source from the Referer header and the URL's UTM parameters, each
 * shortened to its limit.
 *
 * @param request - Request details.
 * @returns The traffic source of the click.
 */
function readSource(request: ClickRequestContext): TrafficSource {
  const url = new URL(request.url);
  const utm = (name: string) =>
    clipText(
      url.searchParams.get(`utm_${name}`) ?? undefined,
      CLICK_TEXT_LIMITS.utm,
    );
  return {
    ...classifyReferrer(request.referrer),
    utmSource: utm('source'),
    utmMedium: utm('medium'),
    utmCampaign: utm('campaign'),
    utmTerm: utm('term'),
    utmContent: utm('content'),
    queryString: clipText(
      url.search ? url.search.slice(1) : undefined,
      CLICK_TEXT_LIMITS.queryString,
    ),
  };
}

/** Use case: build a click from a redirect request and store it. */
export class RecordClickUseCase {
  constructor(
    private readonly clicks: ClickRepository,
    private readonly userAgents: UserAgentParser,
    private readonly visitorIds: VisitorIdGenerator,
    private readonly clock: Clock,
    private readonly limiter: ClickLimiter,
  ) {}

  /**
   * Builds the click with every piece of metadata the request carries, then saves it. A
   * visitor over the limit still gets the redirect, but the click is dropped and nothing is
   * returned, so that repeated requests cannot fill the database.
   */
  async execute({
    linkId,
    clickedAt,
    request: rawRequest,
  }: RecordClickInput): Promise<Click | undefined> {
    if (!(await this.limiter.allows(rawRequest.ipAddress))) {
      return undefined;
    }
    const request = boundHeaders(rawRequest);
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
