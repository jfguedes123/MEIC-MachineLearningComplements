"use client"

import Link from "next/link"
import { MapPin, Clock, Tag } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { StarRating } from "@/components/star-rating"
import type { Business } from "@/lib/types"

interface BusinessCardProps {
  business: Business
  showFullDetails?: boolean
}

export function BusinessCard({ business, showFullDetails = false }: BusinessCardProps) {
  const todayIndex = new Date().getDay()
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
  
  // 🔥 THE FIX: We check if business.hours exists before asking for 'Wednesday'
  const today = days[todayIndex] as keyof NonNullable<typeof business.hours>
  const todayHours = business.hours ? business.hours[today] : null

  const content = (
    <Card className="transition-all hover:shadow-md hover:border-primary h-full flex flex-col">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <CardTitle className="text-lg truncate">{business.name}</CardTitle>
            <div className="flex items-center gap-1 mt-1 text-sm text-muted-foreground">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {business.address}, {business.city}, {business.state} {business.postal_code}
              </span>
            </div>
          </div>
          <Badge
            variant={business.is_open ? "default" : "secondary"}
            className={business.is_open ? "bg-green-600 text-white shrink-0" : "shrink-0"}
          >
            {business.is_open ? "Open" : "Closed"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pt-0 flex-1 flex flex-col">
        <div className="flex items-center gap-2 mb-3">
          <StarRating stars={business.predicted_rating || business.stars} showValue />
          <span className="text-sm text-muted-foreground">
            ({business.review_count} actual reviews)
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5 mb-3">
          {business.categories?.map((category) => (
            <Badge key={category} variant="outline" className="text-xs">
              <Tag className="h-2.5 w-2.5 mr-1" />
              {category}
            </Badge>
          ))}
        </div>

        <div className="mt-auto">
          {todayHours ? (
            <div className="flex items-center gap-1 text-sm text-muted-foreground mb-3">
              <Clock className="h-3.5 w-3.5" />
              <span>Today: {todayHours}</span>
            </div>
          ) : (
            <div className="flex items-center gap-1 text-sm text-muted-foreground mb-3">
              <Clock className="h-3.5 w-3.5" />
              <span>Hours not listed</span>
            </div>
          )}
        </div>

        {showFullDetails && (
          <>
            <div className="mt-4 pt-4 border-t border-border">
              <h4 className="text-sm font-medium mb-2">Location</h4>
              <p className="text-xs text-muted-foreground">
                Latitude: {business.latitude}, Longitude: {business.longitude}
              </p>
            </div>

            {business.attributes && Object.keys(business.attributes).length > 0 && (
              <div className="mt-4 pt-4 border-t border-border">
                <h4 className="text-sm font-medium mb-2">Attributes</h4>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(business.attributes).map(([key, value]) => (
                    <Badge key={key} variant="secondary" className="text-xs">
                      {key}: {String(value)}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {business.hours && Object.keys(business.hours).length > 0 && (
              <div className="mt-4 pt-4 border-t border-border">
                <h4 className="text-sm font-medium mb-2">Hours</h4>
                <div className="grid grid-cols-2 gap-1 text-xs text-muted-foreground">
                  {Object.entries(business.hours).map(([day, hours]) => (
                    <div key={day} className="flex justify-between">
                      <span className="font-medium">{day}:</span>
                      <span>{hours || "Closed"}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        <div className="mt-3 pt-3 border-t border-border">
          <p className="text-xs text-muted-foreground truncate">
            ID: {business.business_id}
          </p>
        </div>
      </CardContent>
    </Card>
  )

  if (showFullDetails) {
    return content
  }

  return (
    <Link href={`/business/${business.business_id}`} className="block h-full">
      {content}
    </Link>
  )
}