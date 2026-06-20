// plugins/websocket.server.ts
// Provides WebSocket support for Node < 22 (Supabase realtime needs it)
import ws from 'ws'

export default defineNuxtPlugin(() => {
  if (process.server && !globalThis.WebSocket) {
    // @ts-ignore
    globalThis.WebSocket = ws
  }
})
