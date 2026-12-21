import type { Profile } from './types/profile.types';

/**
 * The site owner's personal page, served at `/`. Links go through short links on this site
 * (create each slug in the admin panel), so the page's clicks show up in the analytics.
 */
export const PROFILE: Profile = {
  name: 'Hugo Páez',
  initials: 'HP',
  headline: {
    en: 'Backend Software Engineer at MACH · Chile',
    es: 'Software Engineer Backend en MACH · Chile',
  },
  bio: {
    en: 'I build backend services for MACH, and in my side projects I build products end to end: TypeScript and Rust backends, native Android and iOS apps, hybrid apps in React Native, Windows desktop apps, React frontends and cloud services on AWS, Cloudflare and VPS. I care about clean architecture, clean code, design patterns, unit tests and open source.',
    es: 'Trabajo desarrollando servicios backend para MACH, y en mis proyectos en paralelo construyo productos de punta a punta: backends en TypeScript y Rust, apps nativas para Android e iOS, apps híbridas en React Native, apps de escritorio para Windows, frontends en React y servicios cloud en AWS, Cloudflare y VPS. Me importan la clean architecture, el clean code, los design patterns, los unit tests y el open source.',
  },
  skills: [
    {
      title: { en: 'Languages', es: 'Lenguajes' },
      skills: [
        'TypeScript',
        'JavaScript',
        'Rust',
        'Go',
        'Kotlin',
        'Swift',
        'Python',
        'PHP',
        'Java',
      ],
    },
    {
      title: { en: 'Backend', es: 'Backend' },
      skills: [
        'Node.js',
        'Hono',
        'FastAPI',
        'CodeIgniter',
        'Laravel / Lumen',
        'REST APIs',
        'Microservices',
      ],
    },
    {
      title: { en: 'Frontend', es: 'Frontend' },
      skills: [
        'React',
        'Next.js',
        'Astro',
        'Vite',
        'Tailwind CSS',
        'shadcn/ui',
      ],
    },
    {
      title: { en: 'Mobile and desktop', es: 'Mobile y desktop' },
      skills: [
        'Android',
        'iOS',
        'React Native',
        'UniFFI',
        'Windows desktop apps',
        'Apple Wallet / Google Wallet',
      ],
    },
    {
      title: { en: 'Data', es: 'Datos' },
      skills: ['MySQL / MariaDB', 'SQLite', 'Cloudflare D1'],
    },
    {
      title: { en: 'Cloud and DevOps', es: 'Cloud y DevOps' },
      skills: [
        'AWS Lambda',
        'API Gateway',
        'Cloudflare Workers',
        'VPS',
        'Docker',
        'GitHub Actions',
      ],
    },
  ],
  links: [
    { slug: 'github', label: 'GitHub', icon: 'github' },
    { slug: 'linkedin', label: 'LinkedIn', icon: 'linkedin' },
    { slug: 'twitter', label: 'X / Twitter', icon: 'x' },
    { slug: 'instagram', label: 'Instagram', icon: 'instagram' },
    { slug: 'facebook', label: 'Facebook', icon: 'facebook' },
  ],
  projects: [
    {
      slug: 'ok-ship',
      name: 'Ok-Ship',
      description: {
        en: 'Website for a naval engineering and maritime consulting firm, with a client portal where shipowners keep their fleet documents in folders. Built with Setinfo.',
        es: 'Sitio web de una consultora de ingeniería naval y gestión marítima, con un portal donde cada cliente consulta los documentos de su flota. Hecho con Setinfo.',
      },
    },
    {
      slug: 'masterplagas',
      name: 'MasterPlagas',
      description: {
        en: 'Website and admin panel for a pest control company, with service pages and quote requests. Built with Setinfo.',
        es: 'Sitio web y panel de administración para una empresa de control de plagas, con servicios y solicitudes de presupuesto. Hecho con Setinfo.',
      },
    },
    {
      slug: 'tololo',
      name: 'Tololo',
      description: {
        en: 'Website for a restaurant group with three venues, with menus, opening hours and bookings. Built with Setinfo.',
        es: 'Sitio web de un grupo de restaurantes con tres locales, con cartas, horarios y reservas. Hecho con Setinfo.',
      },
    },
    {
      slug: 'quiltro-bot',
      name: 'Quiltro',
      description: {
        en: 'Multipurpose Discord bot in TypeScript: music, Valorant and CS2 stats and Chilean utilities, in English and Spanish.',
        es: 'Bot de Discord multipropósito en TypeScript: música, estadísticas de Valorant y CS2 y utilidades chilenas, en español e inglés.',
      },
    },
    {
      slug: 'sorteos',
      name: 'Sorteos by BS97',
      description: {
        en: 'Windows desktop app in Rust that runs fair giveaways in Twitch chat.',
        es: 'App de escritorio para Windows, en Rust, que hace sorteos justos en el chat de Twitch.',
      },
    },
    {
      slug: 'nolva',
      name: 'Nolva',
      description: {
        en: 'Document scanner for Android and iOS, with a shared Rust core: page detection, filters and PDF and Word export.',
        es: 'Escáner de documentos para Android e iOS con un núcleo compartido en Rust: detección de páginas, filtros y exportación a PDF y Word.',
      },
    },
  ],
};
