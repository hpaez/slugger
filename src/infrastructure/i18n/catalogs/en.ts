/**
 * English messages. This catalog defines the set of keys; every other locale must provide
 * the same keys, which the `Messages` type enforces. Placeholders use `{name}`.
 */
export const en = {
  'app.name': 'slugger',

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
  'links.count': '{count} total',
  'links.search.label': 'Search links',
  'links.search.placeholder': 'Slug, title or destination',
  'links.search.submit': 'Search',
  'links.search.clear': 'Clear',
  'links.noResults.title': 'No links match “{query}”',
  'links.noResults.body': 'Try another slug, title or destination.',
  'links.column.link': 'Short link',
  'links.column.destination': 'Destination',
  'links.column.status': 'Status',
  'links.column.created': 'Created',
  'links.column.clicks': 'Clicks',
  'links.column.recent': 'Last 24 h',
  'links.status.active': 'Active',
  'links.status.paused': 'Paused',
  'links.status.expired': 'Expired',
  'links.expires': 'Expires {date}',
  'links.expired': 'Expired {date}',

  'auth.signedInAs': 'Signed in as {email}',
  'auth.signOut': 'Sign out',

  'footer.version': 'Version {version}',
} as const;
