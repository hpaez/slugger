/**
 * English messages. This catalog defines the set of keys; every other locale must provide
 * the same keys, which the `Messages` type enforces. Placeholders use `{name}`.
 */
export const en = {
  'app.name': 'slugger',
  'app.tagline': 'Short links and click analytics',

  'nav.label': 'Main navigation',
  'nav.links': 'Links',
  'nav.skipToContent': 'Skip to content',

  'theme.label': 'Theme',
  'theme.system': 'System',
  'theme.light': 'Light',
  'theme.dark': 'Dark',

  'language.label': 'Language',
  'language.en': 'English',
  'language.es': 'Español',

  'links.title': 'Links',
  'links.empty.title': 'No links yet',
  'links.empty.body':
    'Short links you create will appear here with their click counts.',

  'footer.version': 'Version {version}',
} as const;
