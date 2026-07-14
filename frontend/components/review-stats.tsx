"use client"

import { ThumbsUp, Laugh, Sparkles, Star, FileText } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import type { ReviewStats as ReviewStatsType } from "@/lib/types"

interface ReviewStatsProps {
  stats: ReviewStatsType
}

export function ReviewStats({ stats }: ReviewStatsProps) {
  const statItems = [
    {
      label: "Average Stars",
      value: stats.average_stars.toFixed(2),
      icon: Star,
      color: "text-accent",
    },
    {
      label: "Avg Useful",
      value: stats.average_useful.toFixed(2),
      icon: ThumbsUp,
      color: "text-primary",
    },
    {
      label: "Avg Funny",
      value: stats.average_funny.toFixed(2),
      icon: Laugh,
      color: "text-chart-4",
    },
    {
      label: "Avg Cool",
      value: stats.average_cool.toFixed(2),
      icon: Sparkles,
      color: "text-chart-2",
    },
    {
      label: "Total Reviews",
      value: stats.total_reviews.toString(),
      icon: FileText,
      color: "text-muted-foreground",
    },
  ]

  return (
    <Card className="bg-secondary/50">
      <CardContent className="p-4">
        <h3 className="font-semibold text-foreground mb-4">Review Statistics</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {statItems.map((item) => (
            <div
              key={item.label}
              className="flex flex-col items-center text-center p-3 bg-card rounded-lg"
            >
              <item.icon className={`h-5 w-5 ${item.color} mb-2`} />
              <p className="text-2xl font-bold text-foreground">{item.value}</p>
              <p className="text-xs text-muted-foreground">{item.label}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
