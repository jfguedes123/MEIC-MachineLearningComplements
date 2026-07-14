import { notFound } from "next/navigation"
import {
  MapPin,
  Clock,
  Tag,
  FileText,
  Globe,
  CheckCircle,
  XCircle,
  BarChart // <-- ADICIONADO AQUI! Era isto que faltava.
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Navigation } from "@/components/navigation"
import { StarRating } from "@/components/star-rating"
import { ReviewCard } from "@/components/review-card"

async function fetchBusiness(id: string) {
  try {
    const res = await fetch(`http://backend:8000/api/businesses/${id}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return res.json();
  } catch (error) {
    console.error("Backend connection failed:", error);
    return null;
  }
}

async function fetchAspectSummary(id: string) {
  try {
    const res = await fetch(`http://backend:8000/api/businesses/${id}/aspect_summary`, { cache: 'no-store' });
    if (!res.ok) return null;
    return res.json();
  } catch (error) {
    return null;
  }
}

interface PageProps {
  params: Promise<{ business_id: string }>
}

export default async function BusinessPage({ params }: PageProps) {
  const { business_id } = await params
  
  // Vamos buscar os dados em paralelo (Mais rápido!)
  const [business, aspectData] = await Promise.all([
    fetchBusiness(business_id),
    fetchAspectSummary(business_id)
  ]);

  if (!business) {
    notFound();
  }
  
  const reviews = business.reviews || [];
  const attributes = business.attributes || {};
  const hours = business.hours || {};
  const aspectSummary = aspectData?.summary || {};
  const aspectCategory = aspectData?.categoria_usada || "N/A";

  const days = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ] as const

  return (
    <div className="min-h-screen bg-background">
      <Navigation />

      <main className="container mx-auto px-4 py-8">
        <Card className="mb-8">
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h1 className="text-3xl font-bold text-foreground">
                    {business.name}
                  </h1>
                  <Badge
                    variant={business.is_open ? "default" : "secondary"}
                    className={
                      business.is_open
                        ? "bg-green-600 text-white"
                        : "bg-destructive text-destructive-foreground"
                    }
                  >
                    {business.is_open ? (
                      <span className="flex items-center gap-1">
                        <CheckCircle className="h-3 w-3" />
                        Open
                      </span>
                    ) : (
                      <span className="flex items-center gap-1">
                        <XCircle className="h-3 w-3" />
                        Closed
                      </span>
                    )}
                  </Badge>
                </div>

                <div className="flex items-center gap-2 mb-4">
                  <StarRating stars={business.stars} size="lg" showValue />
                  <span className="text-muted-foreground">
                    ({business.review_count} reviews)
                  </span>
                </div>

                <div className="flex items-start gap-2 text-muted-foreground mb-2">
                  <MapPin className="h-4 w-4 mt-0.5 shrink-0" />
                  <span>
                    {business.address}, {business.city}, {business.state}{" "}
                    {business.postal_code}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 mt-4">
                  {business.categories?.map((category: string) => (
                    <Badge
                      key={category}
                      variant="outline"
                      className="flex items-center gap-1"
                    >
                      <Tag className="h-3 w-3" />
                      {category}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-border">
              <p className="text-sm text-muted-foreground">
                Business ID:{" "}
                <code className="bg-secondary px-2 py-1 rounded">
                  {business.business_id}
                </code>
              </p>
            </div>
          </CardContent>
        </Card>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            
            {/* CARTÃO DE RESUMO (BizReview AI) */}
            {Object.keys(aspectSummary).length > 0 && (
              <Card className="bg-slate-50 dark:bg-slate-900 border-primary/20">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center gap-2 text-primary">
                    <BarChart className="h-5 w-5" />
                    Resumo de Avaliações (BizReview AI)
                  </CardTitle>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">
                    Baseado em {reviews.length} reviews • Dicionário: {aspectCategory}
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
                    {Object.entries(aspectSummary).map(([aspeto, dados]: [string, any]) => {
                      const numEstrelas = Math.round(((dados.score + 1) / 2) * 4 + 1);
                      return (
                        <div key={aspeto} className="flex flex-col p-3 bg-white dark:bg-slate-950 rounded-lg shadow-sm border border-slate-100 dark:border-slate-800 transition-all hover:shadow-md">
                          <span className="font-semibold text-sm capitalize mb-1">{aspeto}</span>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                               <span className="text-amber-500 tracking-tighter text-sm">
                                 {"⭐".repeat(numEstrelas)}{"☆".repeat(5 - numEstrelas)}
                               </span>
                               <span className="text-xs font-bold text-slate-500">{numEstrelas.toFixed(1)}</span>
                            </div>
                            <span className="text-[10px] text-muted-foreground bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full font-medium">
                              {dados.mentions} {dados.mentions === 1 ? 'menção' : 'menções'}
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            )}

            <div>
              <h2 className="text-xl font-semibold text-foreground mb-4 flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Reviews ({reviews.length})
              </h2>
              {reviews.length > 0 ? (
                <div className="space-y-4">
                  {reviews.map((review: any) => {
                  const categoria = business.categories && business.categories.length > 0 
                    ? business.categories 
                    : "";

                  return (
                    <ReviewCard
                      key={review.review_id}
                      review={review}
                      showUser={true}
                      showBusiness={false}
                      categoriaNegocio={categoria}
                    />
                  );
                })}
                </div>
              ) : (
                <Card>
                  <CardContent className="p-8 text-center text-muted-foreground">
                    No reviews yet. Be the first to review!
                  </CardContent>
                </Card>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Business Hours
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-2">
                  {days.map((day) => {
                    const dailyHours = hours[day]
                    const isToday =
                      day ===
                      [
                        "Sunday",
                        "Monday",
                        "Tuesday",
                        "Wednesday",
                        "Thursday",
                        "Friday",
                        "Saturday",
                      ][new Date().getDay()]

                    return (
                      <div
                        key={day}
                        className={`flex justify-between text-sm py-1 px-2 rounded ${
                          isToday ? "bg-primary/10 font-medium" : ""
                        }`}
                      >
                        <span
                          className={
                            isToday ? "text-primary" : "text-muted-foreground"
                          }
                        >
                          {day}
                        </span>
                        <span
                          className={isToday ? "text-primary" : "text-foreground"}
                        >
                          {dailyHours || "Closed"}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Globe className="h-5 w-5" />
                  Location
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Address</span>
                    <span className="text-foreground text-right">
                      {business.address}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">City</span>
                    <span className="text-foreground">{business.city}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">State</span>
                    <span className="text-foreground">{business.state}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Postal Code</span>
                    <span className="text-foreground">{business.postal_code}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Latitude</span>
                    <span className="text-foreground font-mono text-xs">
                      {business.latitude}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Longitude</span>
                    <span className="text-foreground font-mono text-xs">
                      {business.longitude}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {Object.keys(attributes).length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Business Attributes</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-2 text-sm">
                    {Object.entries(attributes).map(([key, value]) => (
                      <div key={key} className="flex justify-between">
                        <span className="text-muted-foreground">{key}</span>
                        <span className="text-foreground">
                          {typeof value === "boolean"
                            ? value
                              ? "Yes"
                              : "No"
                            : String(value)}
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">All Attributes</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">business_id</span>
                    <span className="font-mono text-xs text-foreground">
                      {business.business_id}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">name</span>
                    <span className="text-foreground">{business.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">stars</span>
                    <span className="text-foreground">{business.stars}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">review_count</span>
                    <span className="text-foreground">{business.review_count}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">is_open</span>
                    <span className="text-foreground">
                      {business.is_open ? "true" : "false"}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-muted-foreground">categories</span>
                    <div className="flex flex-wrap gap-1">
                      {business.categories?.map((cat: string) => (
                        <Badge
                          key={cat}
                          variant="secondary"
                          className="text-xs"
                        >
                          {cat}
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