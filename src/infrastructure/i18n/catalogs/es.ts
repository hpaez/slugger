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

  'links.new': 'Nuevo enlace',
  'links.column.actions': 'Acciones',
  'links.action.stats': 'Estadísticas',
  'links.action.edit': 'Editar',
  'links.action.pause': 'Pausar',
  'links.action.resume': 'Reanudar',
  'links.action.delete': 'Borrar',

  'notice.created': 'Se creó {slug}.',
  'notice.updated': 'Se guardó {slug}.',
  'notice.paused':
    'Se pausó {slug}. Responde “no encontrado” hasta que lo reanudes.',
  'notice.resumed': 'Se reanudó {slug}.',
  'notice.deleted': 'Se borró {slug} y sus clics.',

  'form.create.title': 'Nuevo enlace',
  'form.edit.title': 'Editar {slug}',
  'form.errors': 'Corrige los campos marcados abajo.',
  'form.slug.label': 'Slug',
  'form.slug.hint': 'Letras, números, - y _. Déjalo vacío para uno al azar.',
  'form.slug.fixed':
    'El slug no se puede cambiar, así los enlaces que ya compartiste siguen funcionando.',
  'form.destination.label': 'URL de destino',
  'form.destination.hint':
    'Adónde van las visitas. Debe empezar con http:// o https://.',
  'form.title.label': 'Título',
  'form.title.hint': 'Opcional. Solo se muestra en este panel.',
  'form.expiresAt.label': 'Vence',
  'form.expiresAt.hint':
    'Opcional. Después de esta hora el enlace responde “no encontrado”. Zona horaria: {timeZone}.',
  'form.optional': 'opcional',
  'form.submit.create': 'Crear enlace',
  'form.submit.save': 'Guardar cambios',
  'form.cancel': 'Cancelar',

  'error.invalid-slug':
    'Usa de 1 a 64 letras, números, - o _, empezando con letra o número. admin, api, assets y healthz están reservados.',
  'error.slug-taken': 'Otro enlace ya usa este slug.',
  'error.invalid-destination-url':
    'Escribe una URL completa que empiece con http:// o https://, de hasta 2.048 caracteres.',
  'error.invalid-title': 'El título puede tener hasta 120 caracteres.',
  'error.invalid-expiry': 'Elige una fecha y hora en el futuro.',

  'delete.title': '¿Borrar {slug}?',
  'delete.body':
    'El enlace deja de funcionar y se borran todos sus clics. No se puede deshacer. Si solo quieres detenerlo por un tiempo, páusalo.',
  'delete.confirm': 'Borrar definitivamente',

  'notFound.title': 'Enlace no encontrado',
  'notFound.body': 'Puede que lo hayan borrado.',
  'notFound.back': 'Volver a los enlaces',

  'stats.title': 'Estadísticas de {slug}',
  'stats.back': 'Todos los enlaces',
  'stats.created': 'Creado el {date}',
  'stats.total.clicks': 'Clics',
  'stats.total.visitors': 'Visitantes únicos',
  'stats.total.ofAll': 'de {count} en total',
  'stats.column.clicks': 'Clics',

  'period.label': 'Periodo',
  'period.window.label': 'Ventana',
  'period.anchor.label': 'Contar desde',
  'period.anchor.last': 'Más recientes',
  'period.anchor.last.help': 'Cuenta hacia atrás desde ahora.',
  'period.anchor.creation': 'Desde la creación',
  'period.anchor.creation.help':
    'Cuenta las primeras horas o meses de vida del enlace.',
  'period.range': '{from} – {to}',
  'period.months': 'Un mes son 30 días y 12 meses son 365 días.',
  'period.inProgress': 'En curso',
  'period.inProgress.help':
    'El enlace es más nuevo que esta ventana, así que la cifra todavía puede crecer.',

  'insights.chart.title': 'Clics en el tiempo',
  'insights.chart.summary':
    '{count} clics en este periodo. No se cuentan los bots.',
  'insights.chart.bar': '{date}: {count} clics',
  'insights.chart.table': 'Ver como tabla',
  'insights.chart.column.time': 'Hora',
  'insights.chart.column.day': 'Día',
  'insights.chart.column.week': 'Semana',
  'insights.chart.column.period': '30 días',
  'insights.breakdowns.title': 'De dónde vienen los clics',
  'insights.breakdowns.help':
    'Clics del periodo elegido, sin contar bots. Cada lista muestra los 10 valores más comunes.',
  'insights.breakdowns.empty': 'Aún no hay clics.',
  'insights.unknown': 'Desconocido',
  'insights.direct': 'Directo u oculto',
  'insights.share': '{share} de los clics',
  'breakdown.country': 'Países',
  'breakdown.city': 'Ciudades',
  'breakdown.referrer': 'Referentes',
  'breakdown.browser': 'Navegadores',
  'breakdown.os': 'Sistemas operativos',
  'breakdown.device': 'Dispositivos',
  'breakdown.language': 'Idiomas',
  'device.desktop': 'Escritorio',
  'device.mobile': 'Móvil',
  'device.tablet': 'Tablet',
  'device.tv': 'TV',
  'device.console': 'Consola',
  'device.wearable': 'Wearable',
  'device.other': 'Otro',
  'insights.latest.title': 'Últimos clics',
  'insights.latest.help':
    'Los 20 clics más recientes del periodo elegido, incluidos los bots.',
  'insights.latest.empty': 'Aún no hay clics.',
  'insights.latest.column.time': 'Hora',
  'insights.latest.column.location': 'Ubicación',
  'insights.latest.column.source': 'Origen',
  'insights.latest.column.client': 'Navegador y dispositivo',
  'insights.latest.column.ip': 'Dirección IP',
  'insights.bot': 'Bot',
  'insights.export': 'Descargar CSV',
  'insights.export.help':
    'Todos los clics con todos sus datos, incluidos los bots.',

  'window.all': 'Todo el historial',
  'window.1h': '1 hora',
  'window.2h': '2 horas',
  'window.3h': '3 horas',
  'window.6h': '6 horas',
  'window.12h': '12 horas',
  'window.24h': '24 horas',
  'window.1mo': '1 mes',
  'window.3mo': '3 meses',
  'window.6mo': '6 meses',
  'window.12mo': '12 meses',

  'auth.signedInAs': 'Sesión iniciada como {email}',
  'auth.signOut': 'Cerrar sesión',

  'footer.version': 'Versión {version}',
};
