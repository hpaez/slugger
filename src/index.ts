import { createApp } from './infrastructure/http/app';

export type { Env } from './config/types/env.types';

/** Cloudflare Worker entry point. */
export default createApp();
