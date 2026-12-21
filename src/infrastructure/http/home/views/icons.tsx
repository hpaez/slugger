import type { JSX } from 'hono/jsx/jsx-runtime';
import type { ProfileIcon } from '../../../../config/types/profile.types';

/** GitHub mark, from Primer Octicons (MIT). */
const GITHUB_PATH =
  'M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656';

/** Arrow pointing out of the page, from Primer Octicons (MIT). */
const ARROW_PATH =
  'M4.53 4.75A.75.75 0 0 1 5.28 4h6.01a.75.75 0 0 1 .75.75v6.01a.75.75 0 0 1-1.5 0v-4.2l-5.26 5.261a.749.749 0 0 1-1.275-.326.749.749 0 0 1 .215-.734L9.48 5.5h-4.2a.75.75 0 0 1-.75-.75Z';

/** The shapes of each icon, drawn on a 16 px grid in the current text color. */
const ICONS: Record<ProfileIcon, () => JSX.Element> = {
  github: () => <path fill="currentColor" d={GITHUB_PATH} />,
  linkedin: () => (
    <>
      <rect fill="currentColor" width="16" height="16" rx="3" />
      <g class="icon-cutout">
        <circle cx="4.6" cy="4.4" r="1.3" />
        <rect x="3.5" y="6.5" width="2.2" height="6.5" rx=".4" />
        <path d="M7.3 6.5h2.1v1c.4-.7 1.2-1.2 2.2-1.2 1.6 0 2.4 1 2.4 2.9V13h-2.2V9.6c0-.9-.3-1.4-1.1-1.4-.8 0-1.3.6-1.3 1.5V13H7.3Z" />
      </g>
    </>
  ),
  x: () => (
    <path
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      d="M2.5 2 13.5 14M13.5 2 2.5 14"
    />
  ),
  instagram: () => (
    <g fill="none" stroke="currentColor" stroke-width="1.6">
      <rect x="1.3" y="1.3" width="13.4" height="13.4" rx="4" />
      <circle cx="8" cy="8" r="3.1" />
      <circle cx="12" cy="4" r=".5" fill="currentColor" />
    </g>
  ),
  facebook: () => (
    <>
      <circle fill="currentColor" cx="8" cy="8" r="8" />
      <path
        class="icon-cutout"
        d="M8.9 16V10.2h1.9l.3-2.2H8.9V6.6c0-.6.2-1.1 1.1-1.1h1.2V3.6c-.2 0-.9-.1-1.7-.1-1.7 0-2.8 1-2.8 2.9V8H4.8v2.2h1.9V16Z"
      />
    </>
  ),
};

/** Which icon to draw. */
export interface IconProps {
  /** The icon. */
  name: ProfileIcon;
}

/**
 * Draws a link's icon in the current text color.
 *
 * @param props - See {@link IconProps}.
 * @returns A decorative 20 px SVG.
 */
export function Icon({ name }: IconProps) {
  const Shape = ICONS[name];
  return (
    <svg
      class="icon"
      viewBox="0 0 16 16"
      width="20"
      height="20"
      aria-hidden="true"
    >
      <Shape />
    </svg>
  );
}

/**
 * Draws the arrow shown at the end of every link.
 *
 * @returns A decorative 16 px SVG.
 */
export function ArrowIcon() {
  return (
    <svg
      class="arrow"
      viewBox="0 0 16 16"
      width="16"
      height="16"
      aria-hidden="true"
    >
      <path fill="currentColor" d={ARROW_PATH} />
    </svg>
  );
}
