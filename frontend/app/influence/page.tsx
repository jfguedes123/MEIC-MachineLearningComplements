export const dynamic = "force-dynamic"

import { Activity, Users, TrendingUp, Zap, Network } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Navigation } from "@/components/navigation"
import type { Influencer, BusinessReach, CascadeStep } from "@/lib/types"

const BASE = "http://backend:8000"

async function fetchInfluencers(): Promise<Influencer[]> {
  try {
    const res = await fetch(`${BASE}/api/influence/influencers?top_n=30`, { cache: "no-store" })
    if (!res.ok) return []
    const data = await res.json()
    return data.influencers ?? []
  } catch {
    return []
  }
}

async function fetchBusinessReach(): Promise<BusinessReach[]> {
  try {
    const res = await fetch(`${BASE}/api/influence/business-reach?limit=20`, { cache: "no-store" })
    if (!res.ok) return []
    const data = await res.json()
    return data.businesses ?? []
  } catch {
    return []
  }
}

async function fetchCascade(communityId: number): Promise<CascadeStep[]> {
  try {
    const res = await fetch(`${BASE}/api/influence/cascade/${communityId}`, { cache: "no-store" })
    if (!res.ok) return []
    const data = await res.json()
    return data.steps ?? []
  } catch {
    return []
  }
}

const COMMUNITY_COLORS = [
  "bg-blue-500", "bg-purple-500", "bg-green-500",
  "bg-orange-500", "bg-pink-500", "bg-teal-500",
]

export default async function InfluencePage() {
  const [influencers, businessReach] = await Promise.all([
    fetchInfluencers(),
    fetchBusinessReach(),
  ])

  // Unique community IDs from influencers
  const communityIds = [...new Set(influencers.map((i) => i.community_id))].slice(0, 6)

  // Fetch cascade data for each community
  const cascadeResults = await Promise.all(communityIds.map(fetchCascade))
  const cascadeByComm: Record<number, CascadeStep[]> = {}
  communityIds.forEach((cid, idx) => {
    if (cascadeResults[idx].length > 0) cascadeByComm[cid] = cascadeResults[idx]
  })

  const totalInfluencers = influencers.length
  const avgCascadeReach =
    influencers.length > 0
      ? Math.round(influencers.reduce((s, i) => s + i.estimated_cascade_reach, 0) / influencers.length)
      : 0
  const topReach = businessReach[0]?.estimated_reach ?? 0

  return (
    <div className="min-h-screen bg-background">
      <Navigation />

      <main className="container mx-auto px-4 py-8">

        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="h-10 w-10 rounded-lg bg-primary flex items-center justify-center">
              <Zap className="h-6 w-6 text-primary-foreground" />
            </div>
            <h1 className="text-3xl font-bold text-foreground">Influence Spread Forecasting</h1>
          </div>
          <p className="text-muted-foreground max-w-2xl">
            Predicts how reviews and ratings will propagate through Yelp&apos;s social network using the
            Independent Cascade (IC) model. Identifies top influencers per community and estimates the
            network reach of trending businesses via 2-hop BFS from their recent reviewers.
          </p>
        </div>

        {/* Summary stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{totalInfluencers}</p>
                <p className="text-sm text-muted-foreground">Top influencers tracked</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-12 w-12 rounded-full bg-chart-2/20 flex items-center justify-center">
                <Activity className="h-6 w-6 text-chart-2" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{avgCascadeReach.toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">Avg IC cascade reach (6 steps)</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-12 w-12 rounded-full bg-accent/20 flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-accent-foreground" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{topReach.toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">Max 2-hop business reach</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {influencers.length === 0 ? (
          <Card className="mb-8">
            <CardContent className="p-8 text-center text-muted-foreground">
              Influence data not yet generated. Run{" "}
              <code className="bg-secondary px-2 py-0.5 rounded">
                influence_forecasting/influence_spread.ipynb
              </code>{" "}
              first to produce the required parquet files.
            </CardContent>
          </Card>
        ) : (
          <>
            {/* IC Cascade per community */}
            <section className="mb-10">
              <h2 className="text-xl font-semibold text-foreground flex items-center gap-2 mb-4">
                <Activity className="h-5 w-5" />
                Independent Cascade Simulation
                <Badge variant="secondary" className="font-normal">seed = top-3 influencers per community</Badge>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {communityIds.map((cid, i) => {
                  const steps = cascadeByComm[cid] ?? []
                  const maxReach = steps.at(-1)?.cumulative_reach ?? 0
                  const colorClass = COMMUNITY_COLORS[i % COMMUNITY_COLORS.length]
                  return (
                    <Card key={cid}>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-base flex items-center gap-2">
                          <span className={`h-3 w-3 rounded-full ${colorClass}`} />
                          Community {cid}
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        {steps.length === 0 ? (
                          <p className="text-sm text-muted-foreground">No cascade data</p>
                        ) : (
                          <>
                            <div className="flex justify-between text-xs text-muted-foreground mb-2">
                              <span>Step</span>
                              <span>Cumulative reach</span>
                              <span>New reached</span>
                            </div>
                            <div className="space-y-1">
                              {steps.map((s) => {
                                const pct = maxReach > 0 ? (s.cumulative_reach / maxReach) * 100 : 0
                                return (
                                  <div key={s.step} className="flex items-center gap-2">
                                    <span className="text-xs font-mono w-8 text-muted-foreground">
                                      S{s.step}
                                    </span>
                                    <div className="flex-1 bg-muted rounded-full h-2 overflow-hidden">
                                      <div
                                        className={`h-2 rounded-full ${colorClass} opacity-70`}
                                        style={{ width: `${pct}%` }}
                                      />
                                    </div>
                                    <span className="text-xs font-mono w-14 text-right">
                                      {s.cumulative_reach.toLocaleString()}
                                    </span>
                                    <span className="text-xs text-muted-foreground w-12 text-right">
                                      +{s.new_reached.toLocaleString()}
                                    </span>
                                  </div>
                                )
                              })}
                            </div>
                            <p className="text-xs text-muted-foreground mt-3">
                              Final reach:{" "}
                              <span className="font-semibold text-foreground">
                                {maxReach.toLocaleString()} users
                              </span>
                            </p>
                          </>
                        )}
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </section>

            {/* Top influencers table */}
            <section className="mb-10">
              <h2 className="text-xl font-semibold text-foreground flex items-center gap-2 mb-4">
                <Network className="h-5 w-5" />
                Top Influencers by Community
              </h2>
              <Card>
                <CardContent className="p-0 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground">
                        <th className="text-left p-3 font-medium">Community</th>
                        <th className="text-left p-3 font-medium">Name</th>
                        <th className="text-right p-3 font-medium">Fans</th>
                        <th className="text-right p-3 font-medium">Reviews</th>
                        <th className="text-right p-3 font-medium">Betweenness</th>
                        <th className="text-right p-3 font-medium">Degree</th>
                        <th className="text-right p-3 font-medium">Est. Cascade Reach</th>
                      </tr>
                    </thead>
                    <tbody>
                      {influencers.map((inf, idx) => (
                        <tr
                          key={`${inf.community_id}-${inf.user_id}`}
                          className="border-b border-border/50 hover:bg-muted/30 transition-colors"
                        >
                          <td className="p-3">
                            <Badge variant="outline">
                              <span
                                className={`mr-1.5 h-2 w-2 rounded-full inline-block ${
                                  COMMUNITY_COLORS[
                                    communityIds.indexOf(inf.community_id) % COMMUNITY_COLORS.length
                                  ]
                                }`}
                              />
                              Comm {inf.community_id}
                            </Badge>
                          </td>
                          <td className="p-3 font-medium text-foreground">{inf.name}</td>
                          <td className="text-right p-3 font-mono">{inf.fans.toLocaleString()}</td>
                          <td className="text-right p-3 font-mono">{inf.review_count.toLocaleString()}</td>
                          <td className="text-right p-3 font-mono">{inf.betweenness_centrality.toFixed(5)}</td>
                          <td className="text-right p-3 font-mono">{inf.degree_centrality.toFixed(5)}</td>
                          <td className="text-right p-3">
                            <Badge variant="secondary" className="font-mono">
                              ~{inf.estimated_cascade_reach.toLocaleString()}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </section>

            {/* Business network reach */}
            <section>
              <h2 className="text-xl font-semibold text-foreground flex items-center gap-2 mb-4">
                <TrendingUp className="h-5 w-5" />
                Business Network Reach Forecast
                <Badge variant="secondary" className="font-normal">2-hop BFS from recent reviewers</Badge>
              </h2>
              <div className="space-y-2">
                {businessReach.map((biz, idx) => (
                  <Card key={biz.business_id} className="overflow-hidden">
                    <CardContent className="p-0">
                      <div className="flex items-center gap-0">
                        <div className="bg-primary text-primary-foreground p-3 flex items-center justify-center w-12 shrink-0 self-stretch">
                          <span className="font-bold text-sm">#{idx + 1}</span>
                        </div>
                        <div className="flex-1 p-3 min-w-0">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-semibold text-foreground truncate">{biz.name}</p>
                              <div className="flex flex-wrap gap-1 mt-1">
                                {biz.categories.slice(0, 3).map((cat) => (
                                  <Badge key={cat} variant="outline" className="text-xs">{cat}</Badge>
                                ))}
                                {biz.categories.length > 3 && (
                                  <Badge variant="outline" className="text-xs">
                                    +{biz.categories.length - 3}
                                  </Badge>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-4 shrink-0 text-sm">
                              <div className="text-center">
                                <p className="text-muted-foreground text-xs">Seed reviewers</p>
                                <p className="font-mono font-medium">{biz.n_seed_reviewers}</p>
                              </div>
                              <div className="text-center">
                                <p className="text-muted-foreground text-xs">Momentum</p>
                                <p className="font-mono font-bold text-green-600">+{biz.momentum}</p>
                              </div>
                              <div className="text-center">
                                <p className="text-muted-foreground text-xs">Net. Reach</p>
                                <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 text-xs font-mono">
                                  ~{biz.estimated_reach.toLocaleString()}
                                </Badge>
                              </div>
                              <div className="text-center">
                                <p className="text-muted-foreground text-xs">Reach %</p>
                                <Badge className="bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200 text-xs">
                                  {(biz.reach_ratio * 100).toFixed(1)}%
                                </Badge>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  )
}
