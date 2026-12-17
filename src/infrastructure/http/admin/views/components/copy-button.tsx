import type { Translator } from '../../../../i18n/types/i18n.types';

/** Properties of a copy button. */
export interface CopyButtonProps {
  /** Text the button copies. */
  text: string;
  /** Translator. */
  t: Translator;
}

/**
 * Small button that copies a short link. It starts hidden: the panel script shows it where
 * the browser can write to the clipboard.
 *
 * @param props - The text and translator.
 * @returns The button.
 */
export function CopyButton({ text, t }: CopyButtonProps) {
  return (
    <button
      type="button"
      class="icon-button copy-button"
      data-copy={text}
      data-copied={t('links.copied')}
      aria-label={t('links.copy')}
      title={t('links.copy')}
      hidden
    >
      <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
        <path
          class="copy-icon"
          d="M8 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V8zM16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"
        />
        <path class="check-icon" d="M5 12l5 5L20 7" />
      </svg>
    </button>
  );
}
