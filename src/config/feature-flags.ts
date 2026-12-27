import type { Env } from './types/env.types';

/**
 * Names of the unfinished features that are already on main. Everything here is off unless
 * the `FEATURE_FLAGS` setting names it. Remove the name, and its checks, once the feature is
 * ready (CONTRIBUTING.md, "Feature flags").
 */
export const FEATURE_FLAGS = [] as const satisfies readonly string[];

/** Name of a registered feature flag. */
export type FeatureFlag = (typeof FEATURE_FLAGS)[number];

/**
 * Reads the flags that a setting turns on. Unknown names are ignored, so a flag that was
 * removed from the code can stay in the setting without effect.
 *
 * @param registry - Known flags.
 * @param setting - Names separated by commas.
 * @returns The known flags that the setting names.
 */
export function parseFeatureFlags<Flag extends string>(
  registry: readonly Flag[],
  setting = '',
): ReadonlySet<Flag> {
  const names = new Set(setting.split(',').map(name => name.trim()));
  return new Set(registry.filter(flag => names.has(flag)));
}

/**
 * Lists the features turned on for this Worker; none by default.
 *
 * @param env - Worker bindings.
 * @returns The flags that are on.
 */
export function enabledFeatures(env: Env): ReadonlySet<FeatureFlag> {
  return parseFeatureFlags(FEATURE_FLAGS, env.FEATURE_FLAGS);
}
