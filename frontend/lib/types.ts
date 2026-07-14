// User types
export interface User {
  user_id: string
  name: string
  review_count: number
  yelping_since: string
  friends: string[] // Array of user_ids
}

// Review types
export interface Review {
  review_id: string
  user_id: string
  business_id: string
  stars: number
  useful: number
  funny: number
  cool: number
  text: string
  date: string
}

// Business types
export interface BusinessHours {
  Monday?: string
  Tuesday?: string
  Wednesday?: string
  Thursday?: string
  Friday?: string
  Saturday?: string
  Sunday?: string
}

export interface BusinessAttributes {
  [key: string]: string | boolean | null
}

export interface Business {
  business_id: string
  name: string
  address: string
  city: string
  state: string
  postal_code: string
  latitude: number
  longitude: number
  stars: number
  review_count: number
  is_open: boolean
  attributes: BusinessAttributes
  categories: string[]
  hours: BusinessHours
}

// Community Forecasting types
export interface Community {
  community_id: number
  members: number
  avg_review_count: number
  avg_fans: number
  avg_stars: number
  top_degree: number
  top_betweenness: number
}

export interface TimeSeriesPoint {
  month: string
  n_reviews: number
  n_users: number
  avg_stars: number
  n_businesses: number
}

export interface ForecastPoint {
  month: string
  forecast: number
  ci_low: number
  ci_high: number
}

export interface CommunityTimeSeries {
  community_id: number
  history: TimeSeriesPoint[]
  forecast: ForecastPoint[]
}

export interface TrendingBusiness {
  business_id: string
  name: string
  categories: string[]
  recent: number
  prior: number
  momentum: number
  pct_change: number
}

// Influence Spread Forecasting types
export interface Influencer {
  community_id: number
  user_id: string
  name: string
  fans: number
  review_count: number
  avg_stars: number
  betweenness_centrality: number
  degree_centrality: number
  estimated_cascade_reach: number
}

export interface BusinessReach {
  business_id: string
  name: string
  categories: string[]
  n_seed_reviewers: number
  n_total_reviewers: number
  estimated_reach: number
  reach_ratio: number
  momentum: number
  recent: number
  prior: number
}

export interface CascadeStep {
  community_id: number
  step: number
  cumulative_reach: number
  new_reached: number
}

// Review statistics
export interface ReviewStats {
  average_useful: number
  average_funny: number
  average_cool: number
  average_stars: number
  total_reviews: number
}
