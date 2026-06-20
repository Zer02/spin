<template>
  <main class="page">
    <div class="container">
      <NuxtLink to="/explore" class="btn btn-ghost" style="margin-bottom:1.5rem">← Explore</NuxtLink>

      <div v-if="pending" style="padding:4rem 0;text-align:center">
        <span class="spinner" style="width:28px;height:28px;border-width:3px" />
      </div>

      <template v-else-if="venue">
        <div class="page-header">
          <p class="eyebrow">{{ venue.type }} · {{ venue.surface }}</p>
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:1rem;flex-wrap:wrap">
            <h1>{{ venue.name }}</h1>
            <NuxtLink v-if="user" to="/dashboard" class="btn btn-primary" @click.prevent="startLeague">
              Start a league here
            </NuxtLink>
          </div>
          <p v-if="venue.city" class="venue-pin" style="margin-top:0.5rem">
            📍 {{ venue.address ? `${venue.address}, ` : '' }}{{ venue.city }}
          </p>
        </div>

        <!-- Stats -->
        <div class="stat-grid" style="margin-bottom:2rem">
          <div class="stat-cell">
            <p class="stat-label">Courts</p>
            <p class="stat-value">{{ venue.courts }}</p>
          </div>
          <div class="stat-cell">
            <p class="stat-label">Surface</p>
            <p class="stat-value" style="font-size:1rem;text-transform:capitalize">{{ venue.surface }}</p>
          </div>
          <div class="stat-cell">
            <p class="stat-label">Leagues</p>
            <p class="stat-value">{{ leagues?.length ?? 0 }}</p>
          </div>
          <div class="stat-cell">
            <p class="stat-label">Players</p>
            <p class="stat-value">{{ totalPlayers }}</p>
          </div>
        </div>

        <!-- Leagues at this venue -->
        <section class="card" style="overflow:hidden;margin-bottom:2rem">
          <div class="section-header">
            <h3>Leagues at this venue</h3>
          </div>
          <div v-if="!leagues?.length" style="padding:2rem;text-align:center;color:var(--txt-muted)">
            No leagues yet. <NuxtLink to="/dashboard" style="color:var(--serve)">Start one →</NuxtLink>
          </div>
          <NuxtLink
            v-for="l in leagues"
            :key="l.id"
            :to="`/league/${l.slug}`"
            class="league-row"
          >
            <span class="league-row-name">{{ l.name }}</span>
            <div style="display:flex;align-items:center;gap:1rem">
              <span class="muted" style="font-size:0.8rem">{{ l._memberCount }} players</span>
              <span class="status status-accepted">S{{ l.season }}</span>
            </div>
          </NuxtLink>
        </section>

        <!-- Map link -->
        <div v-if="venue.lat && venue.lng" class="card" style="padding:1.25rem;display:flex;align-items:center;justify-content:space-between;gap:1rem">
          <p style="color:var(--txt-secondary);font-size:0.875rem">
            📍 {{ venue.lat.toFixed(5) }}, {{ venue.lng.toFixed(5) }}
          </p>
          <a
            :href="`https://www.google.com/maps?q=${venue.lat},${venue.lng}`"
            target="_blank"
            class="btn btn-ghost"
          >Open in Maps ↗</a>
        </div>
      </template>
    </div>
  </main>
</template>

<script setup lang="ts">
import type { Venue } from '~/types'
definePageMeta({ layout: 'default' })

const route  = useRoute()
const router = useRouter()
const client = useSupabaseClient()
const user   = useSupabaseUser()

const { data: venue, pending } = await useAsyncData(`venue-${route.params.id}`, async () => {
  const { data } = await client.from('venues').select('*').eq('id', route.params.id).single()
  return data as Venue | null
})

const { data: leagues } = await useAsyncData(`venue-leagues-${route.params.id}`, async () => {
  const { data } = await client
    .from('leagues').select('*').eq('venue_id', route.params.id).eq('is_public', true)
  return await Promise.all((data ?? []).map(async l => {
    const { count } = await client.from('league_members').select('id', { count: 'exact', head: true }).eq('league_id', l.id)
    return { ...l, _memberCount: count ?? 0 }
  }))
})

const totalPlayers = computed(() =>
  (leagues.value ?? []).reduce((sum, l) => sum + (l._memberCount ?? 0), 0)
)

function startLeague() {
  router.push({ path: '/dashboard', query: { venueId: route.params.id as string } })
}
</script>

<style scoped>
.venue-pin { font-size: 0.875rem; color: var(--sky); }
.league-row { display: flex; align-items: center; justify-content: space-between; padding: 1rem 1.25rem; border-bottom: 1px solid var(--line); text-decoration: none; transition: background 0.1s; }
.league-row:last-child { border-bottom: none; }
.league-row:hover { background: var(--court-light); }
.league-row-name { font-weight: 600; color: var(--txt-primary); }
</style>
