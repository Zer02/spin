// server/api/venues/create.post.ts
import { serverSupabaseUser, serverSupabaseClient } from '#supabase/server'

export default defineEventHandler(async (event) => {
  const user = await serverSupabaseUser(event)
  if (!user) throw createError({ statusCode: 401, message: 'Not authenticated' })

  const body = await readBody(event)
  const { name, type, address, city, country, lat, lng, courts, surface } = body

  if (!name?.trim()) throw createError({ statusCode: 400, message: 'Venue name required' })

  const db = serverSupabaseClient(event)

  const { data, error } = await db
    .from('venues')
    .insert({
      name: name.trim(),
      type:    type    || 'public',
      address: address || null,
      city:    city    || null,
      country: country || 'US',
      lat:     lat     || null,
      lng:     lng     || null,
      courts:  courts  || 1,
      surface: surface || 'hard',
      created_by: user.id,
    })
    .select()
    .single()

  if (error) throw createError({ statusCode: 500, message: error.message })
  return data
})
