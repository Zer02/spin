// types/index.ts

export interface Profile {
  id: string
  username: string
  display_name: string | null
  avatar_url: string | null
  created_at: string
}

export interface Venue {
  id: string
  name: string
  type: 'public' | 'club' | 'park' | 'indoor' | 'other'
  address: string | null
  city: string | null
  country: string
  lat: number | null
  lng: number | null
  courts: number
  surface: 'hard' | 'clay' | 'grass' | 'carpet' | 'other'
  osm_id: string | null
  created_by: string | null
  verified: boolean
  created_at: string
}

export interface League {
  id: string
  owner_id: string
  venue_id: string | null
  name: string
  slug: string
  description: string | null
  is_public: boolean
  season: number
  created_at: string
  // joined
  venue?: Venue | null
}

export interface LeagueMember {
  id: string
  league_id: string
  profile_id: string
  rating: number
  uncertainty: number
  season_wins: number
  season_losses: number
  career_wins: number
  career_losses: number
  joined_at: string
  // joined
  profiles?: Pick<Profile, 'username' | 'display_name' | 'avatar_url'>
}

export interface Match {
  id: string
  league_id: string
  season: number
  challenger_id: string
  opponent_id: string
  winner_id: string | null
  challenger_score: number | null
  opponent_score: number | null
  status: 'pending' | 'accepted' | 'completed' | 'declined' | 'disputed'
  quality: number | null
  challenger_delta: number | null
  opponent_delta: number | null
  notes: string | null
  created_at: string
  completed_at: string | null
  // joined
  challenger?: Pick<Profile, 'username' | 'display_name'>
  opponent?:   Pick<Profile, 'username' | 'display_name'>
  winner?:     Pick<Profile, 'username' | 'display_name'> | null
}

export interface EloHistory {
  id: string
  league_id: string
  profile_id: string
  season: number
  rating: number
  match_id: string | null
  recorded_at: string
}

export interface LeaderboardRow {
  league_id: string
  profile_id: string
  username: string
  display_name: string | null
  avatar_url: string | null
  rating: number
  uncertainty: number
  season_wins: number
  season_losses: number
  career_wins: number
  career_losses: number
  league_name: string
  league_slug: string
  current_season: number
  venue_name: string | null
  venue_city: string | null
  venue_lat: number | null
  venue_lng: number | null
}
