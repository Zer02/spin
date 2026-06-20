<template>
  <main class="page">
    <div class="container">
      <div class="page-header">
        <p class="eyebrow">Dashboard</p>
        <h1>My Leagues</h1>
      </div>

      <!-- Create league -->
      <section class="card" style="padding:1.5rem;margin-bottom:2rem">
        <h3 style="margin-bottom:1rem">Start a new league</h3>
        <div v-if="createError" class="flash flash-error">{{ createError }}</div>

        <div class="create-form">
          <div>
            <label class="field-label">League name</label>
            <input v-model="form.name" class="input" placeholder="Central Park Ladder" @keydown.enter="createLeague" />
          </div>
          <div>
            <label class="field-label">Description (optional)</label>
            <input v-model="form.description" class="input" placeholder="Weekly ladder for regulars" />
          </div>
          <div>
            <label class="field-label">Venue (optional)</label>
            <VenueSearch v-model="form.venueId" />
          </div>
          <button class="btn btn-primary" style="align-self:flex-end" :disabled="creating || !form.name.trim()" @click="createLeague">
            <span v-if="creating" class="spinner" style="width:14px;height:14px" />
            <span v-else>Create league</span>
          </button>
        </div>
      </section>

      <!-- League list -->
      <div v-if="pending" class="muted" style="padding:2rem 0">Loading…</div>
      <div v-else-if="!leagues?.length" class="empty-state">
        <p>You haven't joined any leagues yet.</p>
        <NuxtLink to="/explore" class="btn btn-primary" style="margin-top:1rem">Find a league near you</NuxtLink>
      </div>
      <div v-else class="league-grid">
        <NuxtLink v-for="l in leagues" :key="l.id" :to="`/league/${l.slug}`" class="league-card card">
          <div class="league-card-top">
            <h2 class="league-name">{{ l.name }}</h2>
            <span class="status status-accepted">S{{ l.season }}</span>
          </div>
          <p v-if="l.venue" class="venue-pin">📍 {{ l.venue.name }}<span v-if="l.venue.city">, {{ l.venue.city }}</span></p>
          <p v-if="l.description" class="league-desc">{{ l.description }}</p>
          <div class="league-meta">
            <span>{{ l._memberCount }} players</span>
            <span v-if="l.owner_id === user?.id" class="owner-badge">Owner</span>
          </div>
        </NuxtLink>
      </div>
    </div>
  </main>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'default', middleware: 'auth' })

const client = useSupabaseClient()
const user   = useSupabaseUser()
const router = useRouter()

const form = reactive({ name: '', description: '', venueId: null as string | null })
const creating    = ref(false)
const createError = ref('')

const { data: leagues, pending, refresh } = await useAsyncData('my-leagues', async () => {
  if (!user.value) return []

  const { data: memberships } = await client
    .from('league_members').select('league_id').eq('profile_id', user.value.id)
  if (!memberships?.length) return []

  const ids = memberships.map(m => m.league_id)
  const { data } = await client
    .from('leagues').select('*, venue:venues(name,city)').in('id', ids).order('created_at', { ascending: false })

  return await Promise.all((data ?? []).map(async l => {
    const { count } = await client.from('league_members').select('id', { count: 'exact', head: true }).eq('league_id', l.id)
    return { ...l, _memberCount: count ?? 0 }
  }))
})

async function createLeague() {
  if (!form.name.trim()) return
  creating.value = true; createError.value = ''

  try {
    const data = await $fetch<{ slug: string }>('/api/leagues/create', {
      method: 'POST',
      body: { name: form.name, description: form.description, venueId: form.venueId },
    })
    router.push(`/league/${data.slug}`)
  } catch (e: any) {
    createError.value = e.data?.message ?? 'Failed to create league'
    creating.value = false
  }
}
</script>

<style scoped>
.create-form { display: grid; grid-template-columns: 1fr 1fr 1fr auto; gap: 0.75rem; align-items: end; }
@media (max-width: 768px) { .create-form { grid-template-columns: 1fr; } }
.league-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px,1fr)); gap: 1rem; }
.league-card { padding: 1.5rem; text-decoration: none; display: flex; flex-direction: column; gap: 0.5rem; transition: border-color 0.15s, transform 0.1s; }
.league-card:hover { border-color: var(--serve); transform: translateY(-2px); }
.league-card-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 0.5rem; }
.league-name { font-size: 1.2rem; color: var(--txt-primary); }
.venue-pin   { font-size: 0.8rem; color: var(--sky); }
.league-desc { font-size: 0.85rem; color: var(--txt-muted); line-height: 1.5; }
.league-meta { display: flex; align-items: center; gap: 0.75rem; font-size: 0.8rem; color: var(--txt-muted); margin-top: auto; padding-top: 0.5rem; }
.owner-badge { font-size: 0.68rem; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--serve); background: rgba(240,180,41,0.1); padding: 0.15rem 0.5rem; border-radius: 99px; }
.empty-state { text-align: center; padding: 4rem; color: var(--txt-muted); }
</style>
