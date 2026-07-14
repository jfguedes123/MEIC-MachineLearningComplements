import { notFound } from "next/navigation"
import { Calendar, FileText, Users } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Navigation } from "@/components/navigation"
import { ReviewCard } from "@/components/review-card"
import { ReviewStats } from "@/components/review-stats"
import { UserCard } from "@/components/user-card"

async function fetchUser(id: string) {
  try {
    const res = await fetch(`http://backend:8000/api/users/${id}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return res.json();
  } catch (error) {
    console.error("Backend connection failed:", error);
    return null;
  }
}

function calculateStats(reviews: any[]) {
  if (!reviews || reviews.length === 0) {
    return {
      average_stars: 0,
      average_useful: 0,
      average_funny: 0,
      average_cool: 0,
      total_reviews: 0,
    };
  }

  const total = reviews.length;
  const sumStars = reviews.reduce((acc, r) => acc + (r.stars || 0), 0);
  const sumUseful = reviews.reduce((acc, r) => acc + (r.useful || 0), 0);
  const sumFunny = reviews.reduce((acc, r) => acc + (r.funny || 0), 0);
  const sumCool = reviews.reduce((acc, r) => acc + (r.cool || 0), 0);

  return {
    average_stars: sumStars / total,
    average_useful: sumUseful / total,
    average_funny: sumFunny / total,
    average_cool: sumCool / total,
    total_reviews: total,
  };
}

interface PageProps {
  params: Promise<{ user_id: string }>
}

export default async function UserProfilePage({ params }: PageProps) {
  const { user_id } = await params
  const user = await fetchUser(user_id);

  if (!user) {
    notFound();
  }

  const reviews = user.reviews || [];
  const stats = calculateStats(reviews);
  
  const friends = (user.friends || []).map((fid: string) => ({
    user_id: fid,
    name: `User ${fid.slice(0, 6)}`,
    review_count: 0
  }));

  const initials = user.name
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)

  return (
    <div className="min-h-screen bg-background">
      <Navigation />

      <main className="container mx-auto px-4 py-8">
        <Card className="mb-8">
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
              <Avatar className="h-24 w-24">
                <AvatarFallback className="bg-primary text-primary-foreground text-2xl">
                  {initials}
                </AvatarFallback>
              </Avatar>

              <div className="flex-1">
                <h1 className="text-3xl font-bold text-foreground mb-2">
                  {user.name}
                </h1>

                <div className="flex flex-wrap items-center gap-4 text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <FileText className="h-4 w-4" />
                    <span>{user.review_count} reviews</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    <span>
                      Member since{" "}
                      {new Date(user.yelping_since).toLocaleDateString("en-US", {
                        month: "long",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Users className="h-4 w-4" />
                    <span>{friends.length} friends</span>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-border">
                  <p className="text-sm text-muted-foreground">
                    User ID: <code className="bg-secondary px-2 py-1 rounded">{user.user_id}</code>
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <ReviewStats stats={stats} />

            <div>
              <h2 className="text-xl font-semibold text-foreground mb-4">
                Reviews ({reviews.length})
              </h2>
              {reviews.length > 0 ? (
                <div className="space-y-4">
                  {reviews.map((review: any) => (
                    <ReviewCard
                      key={review.review_id}
                      review={review}
                      showUser={false}
                      showBusiness={true}
                    />
                  ))}
                </div>
              ) : (
                <Card>
                  <CardContent className="p-8 text-center text-muted-foreground">
                    No reviews yet.
                  </CardContent>
                </Card>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Friends ({friends.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                {friends.length > 0 ? (
                  <div className="space-y-3">
                    {friends.map((friend: any) => (
                      <UserCard key={friend.user_id} user={friend} compact />
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-sm">No friends yet.</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Profile Attributes</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">user_id</span>
                    <span className="font-mono text-foreground">{user.user_id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">name</span>
                    <span className="text-foreground">{user.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">review_count</span>
                    <span className="text-foreground">{user.review_count}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">yelping_since</span>
                    <span className="text-foreground">{user.yelping_since}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-muted-foreground">friends</span>
                    <div className="flex flex-wrap gap-1">
                      {(user.friends || []).map((friendId: string) => (
                        <Badge key={friendId} variant="secondary" className="text-xs font-mono">
                          {friendId.slice(0, 6)}...
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}