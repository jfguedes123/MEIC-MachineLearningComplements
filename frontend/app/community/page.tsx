export const dynamic = "force-dynamic"

import { TrendingUp, Users, Network, BarChart3 } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Navigation } from "@/components/navigation"
import { ForecastChart } from "./forecast-chart"
import type { Community, CommunityTimeSeries, TrendingBusiness } from "@/lib/types"

const BASE = "http://backend:8000"

async function fetchCommunities(): Promise<Community[]> {
  try {
    const res = await fetch(`${BASE}/api/communities?top_n=7`, { cache: "no-store" })
    if (!res.ok) { console.error("[community] /api/communities status:", res.status); return [] }
    const data = await res.json()
    console.log("[community] communities count:", data?.communities?.length, "total_shown:", data?.total_shown)
    return Array.isArray(data?.communities) ? data.communities : []
  } catch (e) {
    console.error("[community] fetchCommunities failed:", e)
    return []
  }
}

async function fetchTimeSeries(id: number): Promise<CommunityTimeSeries | null> {
  try {
    const res = await fetch(`${BASE}/api/community/${id}/timeseries`, { cache: "no-store" })
    if (!res.ok) return null
    return res.json()
  } catch {
    return null
  }
}

async function fetchTrending(): Promise<TrendingBusiness[]> {
  try {
    const res = await fetch(`${BASE}/api/trending?limit=15`, { cache: "no-store" })
    if (!res.ok) return []
    const data = await res.json()
    return data.businesses ?? []
  } catch {
    return []
  }
}

export default async function CommunityPage() {
  const [communities, trending] = await Promise.all([
    fetchCommunities(),
    fetchTrending(),
  ])

  // Fetch time series for each community in parallel
  const tsResults = await Promise.all(
    communities.map((c) => fetchTimeSeries(c.community_id))
  )
  const allTimeSeries: Record<number, CommunityTimeSeries> = {}
  communities.forEach((c, i) => {
    if (tsResults[i]) allTimeSeries[c.community_id] = tsResults[i]!
  })

  const totalMembers = communities.reduce((s, c) => s + c.members, 0)
  const totalCommunities = 640 // from community_summary shape

  return (
    <div className="min-h-screen bg-background">
      <Navigation />

      <main className="container mx-auto px-4 py-8">

        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="h-10 w-10 rounded-lg bg-primary flex items-center justify-center">
              <Network className="h-6 w-6 text-primary-foreground" />
            </div>
            <h1 className="text-3xl font-bold text-foreground">Community Forecasting</h1>
          </div>
          <p className="text-muted-foreground max-w-2xl">
            Social network analysis of Yelp communities in Philadelphia, PA. Communities
            are detected via the Louvain algorithm on the user friendship graph. Review
            activity is forecasted 6 months ahead using ARIMA models.
          </p>
        </div>

        {/* Summary stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Network className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{totalCommunities.toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">Communities detected</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-12 w-12 rounded-full bg-chart-2/20 flex items-center justify-center">
                <Users className="h-6 w-6 text-chart-2" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{totalMembers.toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">Users in top 7 communities</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-12 w-12 rounded-full bg-accent/20 flex items-center justify-center">
                <BarChart3 className="h-6 w-6 text-accent-foreground" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">6 months</p>
                <p className="text-sm text-muted-foreground">ARIMA forecast horizon</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Forecast chart */}
        <section className="mb-10">
          <h2 className="text-xl font-semibold text-foreground flex items-center gap-2 mb-4">
            <TrendingUp className="h-5 w-5" />
            Review Activity Forecast by Community
          </h2>
          {communities.length > 0 ? (
            <ForecastChart communities={communities} allTimeSeries={allTimeSeries} />
          ) : (
            <Card>
              <CardContent className="p-8 text-center text-muted-foreground">
                No community data available. Ensure the backend is running.
              </CardContent>
            </Card>
          )}
        </section>

        {/* Community stats table */}
        <section className="mb-10">
          <h2 className="text-xl font-semibold text-foreground flex items-center gap-2 mb-4">
            <Network className="h-5 w-5" />
            Community Network Metrics
          </h2>
          <Card>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="text-left p-3 font-medium">Community</th>
                    <th className="text-right p-3 font-medium">Members</th>
                    <th className="text-right p-3 font-medium">Avg Reviews/User</th>
                    <th className="text-right p-3 font-medium">Avg Stars</th>
                    <th className="text-right p-3 font-medium">Avg Fans</th>
                    <th className="text-right p-3 font-medium">Top Degree Centrality</th>
                    <th className="text-right p-3 font-medium">Top Betweenness</th>
                  </tr>
                </thead>
                <tbody>
                  {communities.map((c) => (
                    <tr key={c.community_id} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                      <td className="p-3">
                        <Badge variant="outline">Community {c.community_id}</Badge>
                      </td>
                      <td className="text-right p-3 font-mono">{c.members.toLocaleString()}</td>
                      <td className="text-right p-3 font-mono">{c.avg_review_count.toFixed(1)}</td>
                      <td className="text-right p-3 font-mono">{c.avg_stars.toFixed(2)}</td>
                      <td className="text-right p-3 font-mono">{c.avg_fans.toFixed(1)}</td>
                      <td className="text-right p-3 font-mono">{c.top_degree.toFixed(4)}</td>
                      <td className="text-right p-3 font-mono">{c.top_betweenness.toFixed(4)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </section>

        {/* Trending businesses */}
        <section>
          <h2 className="text-xl font-semibold text-foreground flex items-center gap-2 mb-4">
            <TrendingUp className="h-5 w-5" />
            Trending Businesses
            <Badge variant="secondary" className="font-normal">last 12 months vs prior 12 months</Badge>
          </h2>
          <div className="space-y-2">
            {trending.map((biz, idx) => (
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
                              <Badge variant="outline" className="text-xs">+{biz.categories.length - 3}</Badge>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-4 shrink-0 text-sm">
                          <div className="text-center">
                            <p className="text-muted-foreground text-xs">Prior</p>
                            <p className="font-mono font-medium">{biz.prior}</p>
                          </div>
                          <div className="text-center">
                            <p className="text-muted-foreground text-xs">Recent</p>
                            <p className="font-mono font-medium">{biz.recent}</p>
                          </div>
                          <div className="text-center">
                            <p className="text-muted-foreground text-xs">Momentum</p>
                            <p className="font-mono font-bold text-green-600">+{biz.momentum}</p>
                          </div>
                          <div className="text-center">
                            <p className="text-muted-foreground text-xs">Change</p>
                            <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 text-xs">
                              +{biz.pct_change.toFixed(0)}%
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

      </main>
    </div>
  )
}
