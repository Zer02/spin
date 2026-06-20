<template>
  <main class="page">
    <div class="container">
      <div v-if="store.loading" style="padding:4rem 0;text-align:center">
        <span class="spinner" style="width:28px;height:28px;border-width:3px" />
      </div>

      <template v-else-if="store.league">
        <div class="page-header">
          <p class="eyebrow">Season {{ store.league.season }}</p>
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:1rem;flex-wrap:wrap">
            <div>
              <h1>{{ store.league.name }}</h1>
              <NuxtLink v-if="store.league.venue" :to="`/venue/${store.league.venue_id}`" class="venue-link">
                📍 {{ store.league.venue.name }}<span v-if="store.league.venue.city">, {{ store.league.venue.city }}</span>
              </NuxtLink>
            </div>
            <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
              <button v-if="isMember && !isOwner" class="btn btn-ghost" @click="leave">Leave</button>
              <button v-if="!isMember && user" class="btn btn-primary" :disabled="joining" @click="join">
                <span v-if="joining" class="spinner" style="width:12px;height:12px" />
                <span v-else>Join league</span>
              </button>
              <NuxtLink v-if="!user" to="/login" class="btn btn-primary">Sign in to join</NuxtLink>
            </div>
          </div>
        </div>

        <div v-if="flash" class="flash" :class="`flash-${flashType}`">{{ flash }}</div>

        <!-- Incoming challenges -->
        <section v-if="incoming.length" style="margin-bottom:2rem">
          <h3 style="margin-bottom:0.75rem">Incoming challenges</h3>
          <div style="display:flex;flex-direction:column;gap:0.75rem">
            <MatchChallengeCard
              v-for="m in incoming"
              :key="m.id"
              :match="m"
              :current-user-id="user?.id"
              @accepted="store.respondToChallenge(m.id, true)"
              @declined="store.respondToChallenge(m.id, false)"
              @result="openResult"
            />
          </div>
        </section>

        <!-- Active matches -->
        <section v-if="activeMatches.length" style="margin-bottom:2rem">
          <h3 style="margin-bottom:0.75rem">Active matches</h3>
          <div style="display:flex;flex-direction:column;gap:0.75rem">
            <MatchChallengeCard
              v-for="m in activeMatches"
              :key="m.id"
              :match="m"
              :current-user-id="user?.id"
              @result="openResult"
            />
          </div>
        </section>

        <!-- Standings -->
        <section class="card" style="margin-bottom:2rem;overflow:hidden">
          <div class="section-header"><h3>Standings</h3></div>
          <table class="table">
            <thead>
              <tr>
                <th>#</th><th>Player</th><th>Tier</th><th>MMR</th>
                <th>Season</th><th>Career</th>
                <th v-if="isMember && user"></th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(m, i) in store.sortedMembers"
                :key="m.id"
                :class="{ 'my-row': m.profile_id === user?.id }"
              >
                <td class="mono muted">{{ i + 1 }}</td>
                <td><a href="#">{{ m.profiles?.display_name || m.profiles?.username }}</a></td>
                <td><TierBadge :rating="Number(m.rating)" /></td>
                <td class="mono">{{ Number(m.rating).toFixed(1) }}</td>
                <td class="mono">{{ m.season_wins }}-{{ m.season_losses }}</td>
                <td class="mono">{{ m.career_wins }}-{{ m.career_losses }}</td>
                <td v-if="isMember && user && m.profile_id !== user.id">
                  <button class="btn btn-ghost" style="padding:0.3rem 0.7rem;font-size:0.75rem" @click="challenge(m.profile_id)">
                    Challenge
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        <!-- Match history -->
        <section class="card" style="overflow:hidden">
          <div class="section-header"><h3>Recent matches</h3></div>
          <MatchHistoryTable :matches="store.completedMatches.slice(0, 20)" />
        </section>
      </template>

      <!-- Result modal -->
      <ResultModal
        v-if="resultMatch"
        :match="resultMatch"
        @close="resultMatch = null"
        @submit="submitResult"
      />
    </div>
  </main>
</template>

<script setup lang="ts">
import type { Match } from '~/types'
definePageMeta({ layout: 'default' })

const route = useRoute()
const user  = useSupabaseUser()
const store = useLeagueStore()

const slug       = route.params.slug as string
const joining    = ref(false)
const flash      = ref('')
const flashType  = ref<'error'|'success'>('error')
const resultMatch = ref<Match | null>(null)

await store.fetchLeague(slug)

const isMember = computed(() => !!store.members.find(m => m.profile_id === user.value?.id))
const isOwner  = computed(() => store.league?.owner_id === user.value?.id)

const incoming = computed(() =>
  store.pendingMatches.filter(m => m.opponent_id === user.value?.id && m.status === 'pending')
)
const activeMatches = computed(() =>
  store.pendingMatches.filter(m =>
    m.status === 'accepted' &&
    (m.challenger_id === user.value?.id || m.opponent_id === user.value?.id)
  )
)

function setFlash(msg: string, type: 'error'|'success' = 'success') {
  flash.value = msg; flashType.value = type
  setTimeout(() => { flash.value = '' }, 4000)
}

async function join() {
  joining.value = true
  try { await store.joinLeague(); setFlash('Welcome to the league!') }
  catch (e: any) { setFlash(e.message, 'error') }
  joining.value = false
}

async function leave() {
  try { await store.leaveLeague() }
  catch (e: any) { setFlash(e.message, 'error') }
}

async function challenge(opponentId: string) {
  try { await store.challengePlayer(opponentId); setFlash('Challenge sent!') }
  catch (e: any) { setFlash(e.message, 'error') }
}

function openResult(match: Match) { resultMatch.value = match }

async function submitResult({ matchId, winnerId, challengerScore, opponentScore }: any) {
  try {
    await store.submitResult(matchId, winnerId, challengerScore, opponentScore)
    resultMatch.value = null
    setFlash('Result recorded!')
  } catch (e: any) { setFlash(e.message, 'error') }
}

onUnmounted(() => store.$reset())
</script>

<style scoped>
.venue-link { font-size: 0.85rem; color: var(--sky); margin-top: 0.25rem; display: inline-block; }
.venue-link:hover { color: var(--txt-primary); }
.my-row td { background: rgba(240,180,41,0.04); }
</style>
