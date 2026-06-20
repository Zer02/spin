// stores/league.ts
import { defineStore } from 'pinia'
import type { League, LeagueMember, Match } from '~/types'

export const useLeagueStore = defineStore('league', () => {
  const client = useSupabaseClient()

  const league  = ref<League | null>(null)
  const members = ref<LeagueMember[]>([])
  const matches = ref<Match[]>([])
  const loading = ref(false)
  const error   = ref<string | null>(null)

  const sortedMembers = computed(() =>
    [...members.value].sort((a, b) => Number(b.rating) - Number(a.rating))
  )

  const pendingMatches = computed(() =>
    matches.value.filter(m => m.status === 'pending' || m.status === 'accepted')
  )

  const completedMatches = computed(() =>
    matches.value.filter(m => m.status === 'completed')
  )

  async function fetchLeague(slug: string) {
    loading.value = true
    error.value   = null

    const { data, error: err } = await client
      .from('leagues')
      .select('*, venue:venues(*)')
      .eq('slug', slug)
      .single()

    if (err || !data) {
      error.value   = err?.message ?? 'League not found'
      loading.value = false
      return
    }

    league.value = data as League
    await Promise.all([fetchMembers(), fetchMatches()])
    loading.value = false
  }

  async function fetchMembers() {
    if (!league.value) return
    const { data } = await client
      .from('league_members')
      .select('*, profiles(username, display_name, avatar_url)')
      .eq('league_id', league.value.id)
    if (data) members.value = data as LeagueMember[]
  }

  async function fetchMatches() {
    if (!league.value) return
    const { data } = await client
      .from('matches')
      .select(`
        *,
        challenger:profiles!matches_challenger_id_fkey(username, display_name),
        opponent:profiles!matches_opponent_id_fkey(username, display_name),
        winner:profiles!matches_winner_id_fkey(username, display_name)
      `)
      .eq('league_id', league.value.id)
      .order('created_at', { ascending: false })
      .limit(50)
    if (data) matches.value = data as Match[]
  }

  async function challengePlayer(opponentId: string) {
    const user = useSupabaseUser()
    if (!user.value || !league.value) return

    const { error: err } = await client.from('matches').insert({
      league_id:     league.value.id,
      season:        league.value.season,
      challenger_id: user.value.id,
      opponent_id:   opponentId,
      status:        'pending',
    })

    if (err) throw new Error(err.message)
    await fetchMatches()
  }

  async function respondToChallenge(matchId: string, accept: boolean) {
    const { error: err } = await client
      .from('matches')
      .update({ status: accept ? 'accepted' : 'declined' })
      .eq('id', matchId)
    if (err) throw new Error(err.message)
    await fetchMatches()
  }

  async function submitResult(matchId: string, winnerId: string, challengerScore: number | null, opponentScore: number | null) {
    await $fetch('/api/matches/complete', {
      method: 'POST',
      body: { matchId, winnerId, challengerScore, opponentScore },
    })
    await Promise.all([fetchMembers(), fetchMatches()])
  }

  async function joinLeague() {
    const user = useSupabaseUser()
    if (!user.value || !league.value) return

    const { error: err } = await client.from('league_members').insert({
      league_id:  league.value.id,
      profile_id: user.value.id,
    })
    if (err) throw new Error(err.message)
    await fetchMembers()
  }

  async function leaveLeague() {
    const user = useSupabaseUser()
    if (!user.value || !league.value) return

    await client
      .from('league_members')
      .delete()
      .eq('league_id', league.value.id)
      .eq('profile_id', user.value.id)

    await fetchMembers()
  }

  function $reset() {
    league.value  = null
    members.value = []
    matches.value = []
    error.value   = null
  }

  return {
    league, members, matches, loading, error,
    sortedMembers, pendingMatches, completedMatches,
    fetchLeague, fetchMembers, fetchMatches,
    challengePlayer, respondToChallenge, submitResult,
    joinLeague, leaveLeague, $reset,
  }
})
