"use client"

import { useState } from "react"
import {
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { Community, TimeSeriesPoint, ForecastPoint } from "@/lib/types"

interface Props {
  communities: Community[]
  allTimeSeries: Record<number, { history: TimeSeriesPoint[]; forecast: ForecastPoint[] }>
}

const COLORS = [
  "#3b82f6", "#ef4444", "#10b981", "#f59e0b",
  "#8b5cf6", "#ec4899", "#06b6d4",
]

const FORECAST_BOUNDARY = "2022-01-01"

function buildChartData(
  history: TimeSeriesPoint[],
  forecast: ForecastPoint[]
) {
  // Take only data from 2018 onward for readability
  const trimmedHistory = history.filter((p) => p.month >= "2018-01-01")

  const historyPoints = trimmedHistory.map((p) => ({
    month: p.month.slice(0, 7),
    reviews: p.n_reviews,
    users: p.n_users,
    forecast: undefined as number | undefined,
    ci_low: undefined as number | undefined,
    ci_high: undefined as number | undefined,
  }))

  const forecastPoints = forecast.map((p) => ({
    month: p.month.slice(0, 7),
    reviews: undefined as number | undefined,
    users: undefined as number | undefined,
    forecast: Math.max(0, Math.round(p.forecast)),
    ci_low: Math.max(0, Math.round(p.ci_low)),
    ci_high: Math.max(0, Math.round(p.ci_high)),
  }))

  return [...historyPoints, ...forecastPoints]
}

export function ForecastChart({ communities, allTimeSeries }: Props) {
  const [selected, setSelected] = useState(communities[1]?.community_id ?? communities[0]?.community_id)

  const community = communities.find((c) => c.community_id === selected)
  const ts = allTimeSeries[selected]
  const chartData = ts ? buildChartData(ts.history, ts.forecast) : []
  const color = COLORS[communities.findIndex((c) => c.community_id === selected) % COLORS.length]

  return (
    <div className="space-y-4">
      {/* Community selector */}
      <div className="flex flex-wrap gap-2">
        {communities.map((c, i) => (
          <Button
            key={c.community_id}
            variant={c.community_id === selected ? "default" : "outline"}
            size="sm"
            onClick={() => setSelected(c.community_id)}
            style={c.community_id === selected ? { backgroundColor: COLORS[i % COLORS.length], borderColor: COLORS[i % COLORS.length] } : {}}
          >
            Community {c.community_id}
            <span className="ml-1.5 text-xs opacity-75">({c.members.toLocaleString()} members)</span>
          </Button>
        ))}
      </div>

      {community && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
          <div className="bg-muted/50 rounded-lg p-3">
            <p className="text-muted-foreground text-xs">Members</p>
            <p className="font-bold text-lg">{community.members.toLocaleString()}</p>
          </div>
          <div className="bg-muted/50 rounded-lg p-3">
            <p className="text-muted-foreground text-xs">Avg Reviews/User</p>
            <p className="font-bold text-lg">{community.avg_review_count.toFixed(1)}</p>
          </div>
          <div className="bg-muted/50 rounded-lg p-3">
            <p className="text-muted-foreground text-xs">Avg Stars</p>
            <p className="font-bold text-lg">{community.avg_stars.toFixed(2)}</p>
          </div>
          <div className="bg-muted/50 rounded-lg p-3">
            <p className="text-muted-foreground text-xs">Avg Fans</p>
            <p className="font-bold text-lg">{community.avg_fans.toFixed(1)}</p>
          </div>
        </div>
      )}

      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">
              Monthly Review Activity — Community {selected}
            </CardTitle>
            <div className="flex gap-2">
              <Badge variant="outline" className="text-xs">Historical</Badge>
              <Badge className="text-xs" style={{ backgroundColor: color }}>Forecast (ARIMA)</Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={320}>
            <ComposedChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 11 }}
                tickLine={false}
                interval={5}
              />
              <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  fontSize: 12,
                }}
                formatter={(value: any, name: string) => {
                  const labels: Record<string, string> = {
                    reviews: "Reviews",
                    forecast: "Forecast",
                    ci_high: "95% CI upper",
                    ci_low: "95% CI lower",
                  }
                  return [value != null ? Math.round(value) : "—", labels[name] ?? name]
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />

              {/* 95% CI band */}
              <Area
                dataKey="ci_high"
                fill={color}
                fillOpacity={0.15}
                stroke="none"
                legendType="none"
                name="ci_high"
              />
              <Area
                dataKey="ci_low"
                fill="hsl(var(--background))"
                fillOpacity={1}
                stroke="none"
                legendType="none"
                name="ci_low"
              />

              {/* Historical line */}
              <Line
                type="monotone"
                dataKey="reviews"
                stroke={color}
                strokeWidth={2}
                dot={false}
                name="reviews"
                connectNulls={false}
              />

              {/* Forecast line */}
              <Line
                type="monotone"
                dataKey="forecast"
                stroke={color}
                strokeWidth={2}
                strokeDasharray="6 3"
                dot={false}
                name="forecast"
                connectNulls={false}
              />

              <ReferenceLine
                x="2022-01"
                stroke="hsl(var(--muted-foreground))"
                strokeDasharray="4 4"
                label={{ value: "Forecast →", position: "insideTopRight", fontSize: 11 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  )
}
