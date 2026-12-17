import type { Messages } from '../types/i18n.types';

/** Spanish messages. */
export const es: Messages = {
  'app.name': 'slugger',

  'nav.label': 'Navegación principal',
  'nav.links': 'Enlaces',
  'nav.skipToContent': 'Saltar al contenido',

  'theme.label': 'Tema',
  'theme.system': 'Sistema',
  'theme.light': 'Claro',
  'theme.dark': 'Oscuro',

  'language.label': 'Idioma',
  'language.en': 'English',
  'language.es': 'Español',

  'links.title': 'Enlaces',
  'links.empty.title': 'Aún no hay enlaces',
  'links.empty.body':
    'Los enlaces cortos que crees aparecerán aquí con su cantidad de clics.',
  'links.count': '{count} en total',
  'links.search.label': 'Buscar enlaces',
  'links.search.placeholder': 'Slug, título o destino',
  'links.search.submit': 'Buscar',
  'links.search.clear': 'Limpiar',
  'links.noResults.title': 'Ningún enlace coincide con “{query}”',
  'links.noResults.body': 'Prueba con otro slug, título o destino.',
  'links.column.link': 'Enlace corto',
  'links.column.destination': 'Destino',
  'links.column.status': 'Estado',
  'links.column.created': 'Creado',
  'links.column.clicks': 'Clics',
  'links.column.recent': 'Últimas 24 h',
  'links.status.active': 'Activo',
  'links.status.paused': 'Pausado',
  'links.status.expired': 'Vencido',
  'links.expires': 'Vence el {date}',
  'links.expired': 'Venció el {date}',

  'auth.signedInAs': 'Sesión iniciada como {email}',
  'auth.signOut': 'Cerrar sesión',

  'footer.version': 'Versión {version}',
};
