<template>
  <main class="page">
    <div class="container">
      <div class="page-header">
        <p class="eyebrow">Discover</p>
        <h1>Find courts &amp; leagues</h1>
      </div>

      <!-- Search -->
      <div class="search-bar card" style="padding:1rem 1.25rem;margin-bottom:1.5rem;display:flex;gap:0.75rem">
        <input v-model="search" class="input" placeholder="Search by city, venue, or league name…" @input="doSearch" />
        <select v-model="surface" class="input" style="width:140px" @change="doSearch">
          <option value="">All surfaces</option>
          <option value="hard">Hard</option>
          <option value="clay">Clay</option>
          <option value="grass">Grass</option>
          <option value="indoor">Indoor</option>
        </select>
      </div>

      <!-- Venues -->
      <section style="margin-bottom:2.5rem">
        <h3 style="margin-bottom:1rem">Courts &amp; venues</h3>
        <div v-if="loadingVenues" class="muted">Searching…</div>
        <div v-else-if="!venues.length" class="muted">No venues found. <NuxtLink to="/venue/new" style="color:var(--serve)">Add one →</NuxtLink></div>
        <div v-else class="venue-grid">
          <NuxtLink
            v-for="v in venues"
            :key="v.id"
            :to="`/venue/${v.id}`"
            class="venue-card card"
          >
            <div class="venue-card-top">
              <span class="venue-type-badge">{{ v.type }}</span>
              <span v-if="v.verified" title="Verified" style="color:var(--net)">✓</span>
            </div>
            <h4 class="venue-name">{{ v.name }}</h4>
            <p v-if="v.city" class="venue-pin">📍 {{ v.city }}</p>
            <div class="venue-meta">
              <span class="surface-pill" :class="`surface-${v.surface}`">{{ v.surface }}</span>
              <span>{{ v.courts }} court{{ v.courts !== 1 ? 's' : '' }}</span>
            </div>
          </NuxtLink>
        </div>
      </section>

      <!-- Public leagues -->
      <section>
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1rem">
          <h3>Active leagues</h3>
          <NuxtLink v-if="user" to="/dashboard" class="btn btn-primary" style="padding:0.4rem 0.9rem;font-size:0.8rem">
            + Start a league
          </NuxtLink>
        </div>

        <div v-if="loadingLeagues" class="muted">Loading…</div>
        <div v-else-if="!filteredLeagues.length" class="muted">No leagues found.</div>
        <div v-else class="league-list card" style="overflow:hidden">
          <NuxtLink
            v-for="l in filteredLeagues"
            :key="l.id"
            :to="`/league/${l.slug}`"
            class="league-row"
          >
            <div>
              <span class="league-row-name">{{ l.name }}</span>
              <span v-if="l.venue" class="venue-pin" style="margin-left:0.75rem">📍 {{ l.venue.name }}</span>
            </div>
            <div style="display:flex;align-items:center;gap:1rem">
              <span class="muted" style="font-size:0.8rem">{{ l._memberCount }} players</span>
              <span class="status status-accepted">S{{ l.season }}</span>
            </div>
          </NuxtLink>
        </div>
      </section>

      <!-- Add venue CTA -->
      <div class="add-venue-cta card" style="margin-top:2rem;padding:1.5rem;display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap">
        <div>
          <p style="font-weight:600;color:var(--txt-primary)">Don't see your court?</p>
          <p class="muted" style="font-size:0.875rem">Add it and start a league for your local players.</p>
        </div>
        <NuxtLink to="/venue/new" class="btn btn-primary">Add a venue</NuxtLink>
      </div>
    </div>
  </main>
</template>

<script setup lang="ts">
import type { Venue, League } from '~/types'
definePageMeta({ layout: 'default' })

const client = useSupabaseClient()
const user   = useSupabaseUser()

const search  = ref('')
const surface = ref('')
const loadingVenues  = ref(false)
const loadingLeagues = ref(false)
const venues  = ref<Venue[]>([])
const leagues = ref<any[]>([])

const filteredLeagues = computed(() => {
  if (!search.value) return leagues.value
  const q = search.value.toLowerCase()
  return leagues.value.filter(l =>
    l.name.toLowerCase().includes(q) ||
    l.venue?.name?.toLowerCase().includes(q) ||
    l.venue?.city?.toLowerCase().includes(q)
  )
})

async function doSearch() {
  loadingVenues.value = true
  let q = client.from('venues').select('*').order('verified', { ascending: false }).limit(24)
  if (search.value)  q = q.or(`name.ilike.%${search.value}%,city.ilike.%${search.value}%`)
  if (surface.value) q = q.eq('surface', surface.value)
  const { data } = await q
  venues.value = (data ?? []) as Venue[]
  loadingVenues.value = false
}

async function fetchLeagues() {
  loadingLeagues.value = true
  const { data } = await client
    .from('leagues')
    .select('*, venue:venues(name,city)')
    .eq('is_public', true)
    .order('created_at', { ascending: false })
    .limit(30)

  leagues.value = await Promise.all((data ?? []).map(async l => {
    const { count } = await client.from('league_members').select('id', { count: 'exact', head: true }).eq('league_id', l.id)
    return { ...l, _memberCount: count ?? 0 }
  }))
  loadingLeagues.value = false
}

onMounted(() => { doSearch(); fetchLeagues() })
</script>

<style scoped>
.venue-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px,1fr)); gap: 1rem; }
.venue-card { padding: 1.25rem; text-decoration: none; display: flex; flex-direction: column; gap: 0.5rem; transition: border-color 0.15s, transform 0.1s; }
.venue-card:hover { border-color: var(--sky); transform: translateY(-2px); }
.venue-card-top { display: flex; justify-content: space-between; }
.venue-name { font-size: 1rem; font-weight: 600; color: var(--txt-primary); }
.venue-meta { display: flex; align-items: center; gap: 0.5rem; font-size: 0.78rem; color: var(--txt-muted); }
.venue-type-badge { font-size: 0.68rem; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--txt-muted); background: var(--court-light); padding: 0.15rem 0.5rem; border-radius: 99px; }
.surface-pill { font-size: 0.7rem; font-weight: 600; padding: 0.15rem 0.5rem; border-radius: 99px; }
.surface-hard  { background: rgba(96,165,250,0.12); color: #60a5fa; }
.surface-clay  { background: rgba(251,146,60,0.12); color: #fb923c; }
.surface-grass { background: rgba(76,175,138,0.12); color: var(--net); }
.surface-carpet { background: rgba(168,85,247,0.12); color: #c084fc; }
.league-list { }
.league-row { display: flex; align-items: center; justify-content: space-between; padding: 1rem 1.25rem; border-bottom: 1px solid var(--line); text-decoration: none; transition: background 0.1s; }
.league-row:last-child { border-bottom: none; }
.league-row:hover { background: var(--court-light); }
.league-row-name { font-weight: 600; color: var(--txt-primary); }
</style>
