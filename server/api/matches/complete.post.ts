// server/api/matches/complete.post.ts
import { serverSupabaseServiceRole } from '#supabase/server'
import { applyResult, decayUncertainty, matchQuality } from '~/utils/elo'

export default defineEventHandler(async (event) => {
  const { matchId, winnerId, challengerScore, opponentScore } = await readBody(event)

  if (!matchId || !winnerId)
    throw createError({ statusCode: 400, message: 'matchId and winnerId are required' })

  const db = serverSupabaseServiceRole(event)

  const { data: match } = await db.from('matches').select('*').eq('id', matchId).single()
  if (!match) throw createError({ statusCode: 404, message: 'Match not found' })
  if (match.status === 'completed') throw createError({ statusCode: 409, message: 'Match already completed' })
  if (winnerId !== match.challenger_id && winnerId !== match.opponent_id)
    throw createError({ statusCode: 400, message: 'Winner must be a participant' })

  const loserId = winnerId === match.challenger_id ? match.opponent_id : match.challenger_id

  const { data: members } = await db
    .from('league_members')
    .select('*')
    .eq('league_id', match.league_id)
    .in('profile_id', [match.challenger_id, match.opponent_id])

  if (!members || members.length < 2)
    throw createError({ statusCode: 404, message: 'Players not found in league' })

  const wm = members.find(m => m.profile_id === winnerId)!
  const lm = members.find(m => m.profile_id === loserId)!

  const quality = matchQuality(Number(wm.rating), Number(lm.rating))
  const { winnerDelta, loserDelta } = applyResult(
    { rating: Number(wm.rating), uncertainty: Number(wm.uncertainty) },
    { rating: Number(lm.rating), uncertainty: Number(lm.uncertainty) },
  )

  const challengerIsWinner = winnerId === match.challenger_id
  const challengerDelta    = challengerIsWinner ? winnerDelta : loserDelta
  const opponentDelta      = challengerIsWinner ? loserDelta  : winnerDelta

  await Promise.all([
    db.from('matches').update({
      winner_id: winnerId,
      challenger_score: challengerScore ?? null,
      opponent_score:   opponentScore ?? null,
      status:           'completed',
      quality,
      challenger_delta: challengerDelta,
      opponent_delta:   opponentDelta,
      completed_at:     new Date().toISOString(),
    }).eq('id', matchId),

    db.from('league_members').update({
      rating:       Number(wm.rating) + winnerDelta,
      uncertainty:  decayUncertainty(Number(wm.uncertainty)),
      season_wins:  wm.season_wins + 1,
      career_wins:  wm.career_wins + 1,
    }).eq('id', wm.id),

    db.from('league_members').update({
      rating:         Number(lm.rating) + loserDelta,
      uncertainty:    decayUncertainty(Number(lm.uncertainty)),
      season_losses:  lm.season_losses + 1,
      career_losses:  lm.career_losses + 1,
    }).eq('id', lm.id),
  ])

  await db.from('elo_history').insert([
    { league_id: match.league_id, profile_id: winnerId, season: match.season, rating: Number(wm.rating) + winnerDelta, match_id: matchId },
    { league_id: match.league_id, profile_id: loserId,  season: match.season, rating: Number(lm.rating) + loserDelta,  match_id: matchId },
  ])

  return { ok: true, winnerDelta, loserDelta }
})
