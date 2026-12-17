/** Size of the drawing, in SVG units. */
const WIDTH = 120;
const HEIGHT = 28;
/** Space between bars. */
const GAP = 1;

/** Properties of a sparkline. */
export interface SparklineProps {
  /** Values, oldest first. */
  values: readonly number[];
  /** What the drawing shows, for screen readers. */
  label: string;
}

/**
 * Tiny bar chart drawn on the server, one bar per value, scaled to the largest.
 *
 * @param props - Values and label.
 * @returns The SVG.
 */
export function Sparkline({ values, label }: SparklineProps) {
  const max = Math.max(1, ...values);
  const slot = WIDTH / Math.max(1, values.length);
  return (
    <svg
      class="sparkline"
      viewBox={`0 0 ${WIDTH.toString()} ${HEIGHT.toString()}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={label}
    >
      <line class="sparkline-base" x1="0" x2={WIDTH} y1={HEIGHT} y2={HEIGHT} />
      {values.map((value, i) => {
        const height = (value / max) * HEIGHT;
        return value > 0 ? (
          <rect
            x={(i * slot + GAP / 2).toFixed(2)}
            y={(HEIGHT - height).toFixed(2)}
            width={Math.max(0.5, slot - GAP).toFixed(2)}
            height={height.toFixed(2)}
          />
        ) : undefined;
      })}
    </svg>
  );
}
