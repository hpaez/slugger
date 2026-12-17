import type { Child } from 'hono/jsx';
import type {
  LinkField,
  LinkFieldErrors,
} from '../../../../../application/link/types/manage-link.types';
import { MAX_TITLE_LENGTH } from '../../../../../domain/link/link';
import { MAX_DESTINATION_URL_LENGTH } from '../../../../../domain/link/destination-url';
import type { MessageKey, Translator } from '../../../../i18n/types/i18n.types';
import type { LinkFormValues } from '../../link-form';
import type { PageProps } from '../../types/admin.types';
import { CsrfField } from '../components/csrf-field';
import { fieldErrorMessage } from '../error-messages';

/** Properties of the create and edit form. */
export interface LinkFormPageProps extends PageProps {
  /** `create` for a new link; `edit` locks the slug. */
  mode: 'create' | 'edit';
  /** Where the form posts. */
  action: string;
  /** Field values to show. */
  values: LinkFormValues;
  /** Error code of each field that was rejected. */
  errors: LinkFieldErrors;
  /** The request's CSRF token. */
  csrfToken: string;
  /** Host the short links live on, e.g. `hpaez.link`. */
  shortHost: string;
}

/** Properties of one form field. */
interface FieldProps {
  /** Field name, also used for ids. */
  name: LinkField;
  /** Label text. */
  label: MessageKey;
  /** Help text under the input. */
  hint: string;
  /** Whether the field can be left blank. */
  optional?: boolean;
  /** Error code, when the field was rejected. */
  error?: string;
  /** Translator bound to the page's language. */
  t: Translator;
  /** The input element. */
  children: Child;
}

/**
 * A labelled form field with help text and, when rejected, its error.
 *
 * @param props - Field name, texts, error and input.
 * @returns The field.
 */
function Field({
  name,
  label,
  hint,
  optional,
  error,
  t,
  children,
}: FieldProps) {
  return (
    <div class={error ? 'field field-invalid' : 'field'}>
      <label for={name}>
        {t(label)}
        {optional ? (
          <span class="optional"> ({t('form.optional')})</span>
        ) : undefined}
      </label>
      {children}
      <p class="hint" id={`${name}-hint`}>
        {hint}
      </p>
      {error ? (
        <p class="field-error" id={`${name}-error`}>
          {t(fieldErrorMessage(error))}
        </p>
      ) : undefined}
    </div>
  );
}

/**
 * Accessibility attributes that tie an input to its hint and error.
 *
 * @param name - Field name.
 * @param error - Error code, if any.
 * @returns The attributes to spread on the input.
 */
function described(name: LinkField, error?: string) {
  return {
    'id': name,
    name,
    'aria-describedby': error ? `${name}-error ${name}-hint` : `${name}-hint`,
    'aria-invalid': error ? 'true' : undefined,
  };
}

/**
 * Form to create a link or edit one; the slug is fixed once created.
 *
 * @param props - Mode, values, errors and page settings.
 * @returns The page content.
 */
export function LinkFormPage(props: LinkFormPageProps) {
  const { mode, action, values, errors, csrfToken, shortHost, t, timeZone } =
    props;
  const hasErrors = Object.keys(errors).length > 0;
  return (
    <>
      <div class="page-header">
        <h1>
          {mode === 'create'
            ? t('form.create.title')
            : t('form.edit.title', { slug: values.slug })}
        </h1>
      </div>
      <form class="card form" method="post" action={action} novalidate>
        <CsrfField token={csrfToken} />
        {hasErrors ? (
          <p class="form-errors" role="alert">
            {t('form.errors')}
          </p>
        ) : undefined}
        <Field
          name="slug"
          label="form.slug.label"
          hint={t(mode === 'create' ? 'form.slug.hint' : 'form.slug.fixed')}
          optional={mode === 'create'}
          error={errors.slug}
          t={t}
        >
          <div class="input-prefix">
            <span aria-hidden="true">{shortHost}/</span>
            <input
              {...described('slug', errors.slug)}
              type="text"
              value={values.slug}
              maxlength={64}
              autocomplete="off"
              spellcheck={false}
              readonly={mode === 'edit'}
            />
          </div>
        </Field>
        <Field
          name="destinationUrl"
          label="form.destination.label"
          hint={t('form.destination.hint')}
          error={errors.destinationUrl}
          t={t}
        >
          <input
            {...described('destinationUrl', errors.destinationUrl)}
            type="url"
            value={values.destinationUrl}
            maxlength={MAX_DESTINATION_URL_LENGTH}
            placeholder="https://"
            required
          />
        </Field>
        <Field
          name="title"
          label="form.title.label"
          hint={t('form.title.hint')}
          optional
          error={errors.title}
          t={t}
        >
          <input
            {...described('title', errors.title)}
            type="text"
            value={values.title}
            maxlength={MAX_TITLE_LENGTH}
          />
        </Field>
        <Field
          name="expiresAt"
          label="form.expiresAt.label"
          hint={t('form.expiresAt.hint', { timeZone })}
          optional
          error={errors.expiresAt}
          t={t}
        >
          <input
            {...described('expiresAt', errors.expiresAt)}
            type="datetime-local"
            value={values.expiresAt}
          />
        </Field>
        <div class="form-actions">
          <button type="submit">
            {t(mode === 'create' ? 'form.submit.create' : 'form.submit.save')}
          </button>
          <a class="button-secondary" href="/admin">
            {t('form.cancel')}
          </a>
        </div>
      </form>
    </>
  );
}
