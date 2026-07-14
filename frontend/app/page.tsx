import { Sparkles, TrendingUp, MapPin } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Navigation } from "@/components/navigation"
import { BusinessCard } from "@/components/business-card"
import { StarRating } from "@/components/star-rating"

// 1. Ask the backend for a valid user
async function fetchDemoUserId() {
  try {
    const res = await fetch(`http://backend:8000/api/demo_user`, { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();
    return data.user_id;
  } catch (error) {
    console.error("Failed to fetch demo user:", error);
    return null;
  }
}

async function fetchRecommendations(id: string) {
  try {
    const res = await fetch(`http://backend:8000/api/recommendations/${id}`, { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    return data.recommendations || [];
  } catch (error) {
    console.error("Backend connection failed:", error);
    return [];
  }
}

async function fetchUser(id: string) {
  try {
    const res = await fetch(`http://backend:8000/api/users/${id}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return res.json();
  } catch (error) {
    return null;
  }
}

export default async function RecommendationsPage() {

  const currentUserId = await fetchDemoUserId();
  const recommendedBusinesses = await fetchRecommendations(currentUserId)
  const currentUser = await fetchUser(currentUserId)
  
  return (
    <div className="min-h-screen bg-background">
      <Navigation />

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="h-10 w-10 rounded-lg bg-primary flex items-center justify-center">
              <Sparkles className="h-6 w-6 text-primary-foreground" />
            </div>
            <h1 className="text-3xl font-bold text-foreground">
              Recommended for You
            </h1>
          </div>
          <p className="text-muted-foreground max-w-2xl">
            Personalized business recommendations based on your preferences and
            review history. Discover new places you&apos;ll love.
          </p>
          {currentUser && (
            <p className="text-sm text-muted-foreground mt-2">
              Showing recommendations for:{" "}
              <span className="font-medium text-foreground">{currentUser.name}</span>
              <span className="mx-2">|</span>
              User ID: <code className="bg-secondary px-2 py-0.5 rounded">{currentUserId}</code>
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Sparkles className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">
                  {recommendedBusinesses.length}
                </p>
                <p className="text-sm text-muted-foreground">Recommendations</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-12 w-12 rounded-full bg-accent/20 flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-accent-foreground" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">
                  {recommendedBusinesses.length > 0
                    ? (
                        recommendedBusinesses.reduce((acc: number, b: any) => acc + (b.predicted_rating || b.stars), 0) /
                        recommendedBusinesses.length
                      ).toFixed(1)
                    : "0.0"}
                </p>
                <p className="text-sm text-muted-foreground">Avg Predicted Rating</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-12 w-12 rounded-full bg-chart-2/20 flex items-center justify-center">
                <MapPin className="h-6 w-6 text-chart-2" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">
                  {new Set(recommendedBusinesses.map((b: any) => b.city)).size}
                </p>
                <p className="text-sm text-muted-foreground">Cities</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-foreground flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Top Picks for You
            </h2>
            <Badge variant="secondary">
              {recommendedBusinesses.length} businesses
            </Badge>
          </div>

          {recommendedBusinesses.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {recommendedBusinesses.map((business: any) => (
                <BusinessCard key={business.business_id} business={business} />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="p-8 text-center text-muted-foreground">
                No recommendations available. Please ensure the backend is running and the user exists!
              </CardContent>
            </Card>
          )}
        </section>

        <section className="mt-12">
          <h2 className="text-xl font-semibold text-foreground mb-6">
            Detailed View
          </h2>
          <div className="space-y-4">
            {recommendedBusinesses.map((business: any, index: number) => (
              <Card key={business.business_id} className="overflow-hidden">
                <CardContent className="p-0">
                  <div className="flex flex-col lg:flex-row">
                    <div className="bg-primary text-primary-foreground p-4 flex items-center justify-center lg:w-20">
                      <span className="text-2xl font-bold">#{index + 1}</span>
                    </div>

                    <div className="flex-1 p-4">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="text-lg font-semibold text-foreground truncate">
                              {business.name}
                            </h3>
                            <Badge
                              variant={business.is_open ? "default" : "secondary"}
                              className={
                                business.is_open ? "bg-green-600 text-white shrink-0" : "shrink-0"
                              }
                            >
                              {business.is_open ? "Open" : "Closed"}
                            </Badge>
                          </div>

                          <div className="flex items-center gap-2 mb-2">
                            <StarRating stars={business.predicted_rating || business.stars} size="sm" showValue />
                            <span className="text-sm text-muted-foreground">
                              ({business.review_count} actual reviews)
                            </span>
                          </div>

                          <div className="flex items-center text-sm text-muted-foreground mb-2">
                            <MapPin className="h-3.5 w-3.5 mr-1" />
                            {business.address}, {business.city}, {business.state}{" "}
                            {business.postal_code}
                          </div>

                          <div className="flex flex-wrap gap-1">
                            {business.categories?.map((category: string) => (
                              <Badge
                                key={category}
                                variant="outline"
                                className="text-xs"
                              >
                                {category}
                              </Badge>
                            ))}
                          </div>
                        </div>

                        <div className="text-sm text-muted-foreground space-y-1 sm:text-right shrink-0">
                          <p>
                            <span className="font-mono text-xs">
                              {business.business_id}
                            </span>
                          </p>
                          <p>
                            Lat: {business.latitude?.toFixed(4)}, Lng:{" "}
                            {business.longitude?.toFixed(4)}
                          </p>
                        </div>
                      </div>

                      {business.attributes && Object.keys(business.attributes).length > 0 && (
                        <div className="mt-3 pt-3 border-t border-border">
                          <p className="text-xs text-muted-foreground mb-1">
                            Attributes:
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {Object.entries(business.attributes)
                              .slice(0, 4)
                              .map(([key, value]) => (
                                <Badge
                                  key={key}
                                  variant="secondary"
                                  className="text-xs"
                                >
                                  {key}:{" "}
                                  {typeof value === "boolean"
                                    ? value
                                      ? "Yes"
                                      : "No"
                                    : String(value)}
                                </Badge>
                              ))}
                            {Object.keys(business.attributes).length > 4 && (
                              <Badge variant="secondary" className="text-xs">
                                +{Object.keys(business.attributes).length - 4} more
                              </Badge>
                            )}
                          </div>
                        </div>
                      )}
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