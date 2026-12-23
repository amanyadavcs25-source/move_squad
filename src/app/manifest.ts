import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'VYRO — Move with purpose.',
    short_name: 'VYRO',
    description:
      'Train. Track. Connect. Evolve. Your social fitness platform for strength, cardio, PRs, clubs, and local events.',
    start_url: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#101114',
    theme_color: '#101114',
    categories: ['fitness', 'health', 'sports', 'social'],
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'maskable',
      },
    ],
  };
}
