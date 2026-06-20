export default defineNuxtConfig({
  modules: ['@nuxtjs/supabase', '@pinia/nuxt'],

  supabase: {
    redirectOptions: {
      login: '/login',
      callback: '/confirm',
      exclude: ['/', '/explore', '/leaderboard', '/league/*'],
    },
  },

  css: ['~/assets/css/main.css'],

  app: {
    head: {
      title: 'SPIN — Local Tennis Network',
      meta: [
        { name: 'description', content: 'Find courts, join leagues, track your Elo rating.' },
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Mono:wght@400;500&family=Outfit:wght@300;400;500;600&display=swap',
        },
      ],
    },
  },

  // Silence the Node <22 WebSocket warning
  nitro: {
    experimental: { websocket: true },
  },
})
