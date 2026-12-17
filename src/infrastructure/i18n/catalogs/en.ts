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

  'links.new': 'New link',
  'links.column.actions': 'Actions',
  'links.action.stats': 'Stats',
  'links.action.edit': 'Edit',
  'links.action.pause': 'Pause',
  'links.action.resume': 'Resume',
  'links.action.delete': 'Delete',

  'notice.created': 'Created {slug}.',
  'notice.updated': 'Saved {slug}.',
  'notice.paused': 'Paused {slug}. It answers “not found” until you resume it.',
  'notice.resumed': 'Resumed {slug}.',
  'notice.deleted': 'Deleted {slug} and its clicks.',

  'form.create.title': 'New link',
  'form.edit.title': 'Edit {slug}',
  'form.errors': 'Please fix the fields marked below.',
  'form.slug.label': 'Slug',
  'form.slug.hint':
    'Letters, digits, - and _. Leave it blank for a random one.',
  'form.slug.fixed':
    'The slug cannot change, so links you already shared keep working.',
  'form.destination.label': 'Destination URL',
  'form.destination.hint':
    'Where visitors go. It must start with http:// or https://.',
  'form.title.label': 'Title',
  'form.title.hint': 'Optional. Only shown in this panel.',
  'form.expiresAt.label': 'Expires',
  'form.expiresAt.hint':
    'Optional. After this time the link answers “not found”. Time zone: {timeZone}.',
  'form.optional': 'optional',
  'form.submit.create': 'Create link',
  'form.submit.save': 'Save changes',
  'form.cancel': 'Cancel',

  'error.invalid-slug':
    'Use 1 to 64 letters, digits, - or _, starting with a letter or digit. admin, api, assets and healthz are reserved.',
  'error.slug-taken': 'Another link already uses this slug.',
  'error.invalid-destination-url':
    'Enter a full URL that starts with http:// or https://, up to 2,048 characters.',
  'error.invalid-title': 'Keep the title to 120 characters or fewer.',
  'error.invalid-expiry': 'Pick a date and time in the future.',

  'delete.title': 'Delete {slug}?',
  'delete.body':
    'The link stops working and all its clicks are deleted. This cannot be undone. To stop it for a while, pause it instead.',
  'delete.confirm': 'Delete permanently',

  'notFound.title': 'Link not found',
  'notFound.body': 'It may have been deleted.',
  'notFound.back': 'Back to links',

  'stats.title': 'Statistics for {slug}',
  'stats.back': 'All links',
  'stats.created': 'Created {date}',
  'stats.total.clicks': 'Clicks',
  'stats.total.visitors': 'Unique visitors',
  'stats.windows.title': 'Clicks over time',
  'stats.windows.help':
    'Since creation counts the first hours or months of the link’s life. Most recent counts back from now. A month is 30 days and 12 months is 365 days. Bots are not counted.',
  'stats.column.window': 'Window',
  'stats.column.sinceCreation': 'Since creation',
  'stats.column.last': 'Most recent',
  'stats.column.clicks': 'Clicks',
  'stats.column.visitors': 'Visitors',
  'stats.inProgress': 'In progress',
  'stats.inProgress.hint':
    'The link is younger than this window, so the count can still grow.',

  'window.1h': '1 hour',
  'window.2h': '2 hours',
  'window.3h': '3 hours',
  'window.6h': '6 hours',
  'window.12h': '12 hours',
  'window.24h': '24 hours',
  'window.1mo': '1 month',
  'window.3mo': '3 months',
  'window.6mo': '6 months',
  'window.12mo': '12 months',

  'auth.signedInAs': 'Signed in as {email}',
  'auth.signOut': 'Sign out',

  'footer.version': 'Version {version}',
} as const;
