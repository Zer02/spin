// server/api/leagues/create.post.ts
import { serverSupabaseUser, serverSupabaseClient } from '#supabase/server'

function slugify(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48)
}

export default defineEventHandler(async (event) => {
  const user = await serverSupabaseUser(event)
  if (!user) throw createError({ statusCode: 401, message: 'Not authenticated' })

  const { name, description, venueId, isPublic } = await readBody(event)
  if (!name?.trim()) throw createError({ statusCode: 400, message: 'Name required' })

  const db = serverSupabaseClient(event)

  let slug = slugify(name)
  const { count } = await db.from('leagues').select('id', { count: 'exact', head: true }).like('slug', `${slug}%`)
  if (count && count > 0) slug = `${slug}-${Date.now().toString(36)}`

  const { data: league, error } = await db
    .from('leagues')
    .insert({ owner_id: user.id, name: name.trim(), slug, description: description?.trim() || null, venue_id: venueId || null, is_public: isPublic !== false })
    .select()
    .single()

  if (error) throw createError({ statusCode: 500, message: error.message })

  await db.from('league_members').insert({ league_id: league.id, profile_id: user.id })

  return { slug: league.slug }
})
