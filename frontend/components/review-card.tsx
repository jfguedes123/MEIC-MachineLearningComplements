"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { ThumbsUp, Laugh, Sparkles, Calendar } from "lucide-react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { StarRating } from "@/components/star-rating"
import type { Review } from "@/lib/types"

interface ReviewCardProps {
  review: Review
  showUser?: boolean
  showBusiness?: boolean
  categoriaNegocio?: string
}

export function ReviewCard({
  review,
  showUser = true,
  showBusiness = true,
  categoriaNegocio = "TESTE",
}: ReviewCardProps) {
  
  const [analiseIA, setAnaliseIA] = useState<any>(null)
  const [catUsada, setCatUsada] = useState<string>("")
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    async function pedirAnalise() {
      if (!review?.text) return
      setLoading(true)
      try {
        
        const res = await fetch("http://localhost:8000/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: review.text,
            category: categoriaNegocio 
          }),
        })
        const data = await res.json()
        console.log("DADOS RECEBIDOS DO BACKEND:", data);
        setAnaliseIA(data.analysis)
        setCatUsada(data.categoria_usada)
      } catch (error) {
        console.error("Erro a contactar o Backend de IA:", error)
      } finally {
        setLoading(false)
      }
    }

    pedirAnalise()
  }, [review.text, categoriaNegocio])

  return (
    <Card className="transition-all hover:shadow-md">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            {showUser && review.user_id && (
              <Link
                href={`/user/${review.user_id}`}
                className="font-semibold text-foreground hover:text-primary transition-colors block truncate"
              >
                User: <span className="font-mono text-sm">{review.user_id.slice(0, 8)}...</span>
              </Link>
            )}
            {showBusiness && review.business_id && (
              <Link
                href={`/business/${review.business_id}`}
                className="block text-sm text-muted-foreground hover:text-primary transition-colors truncate mt-1"
              >
                Business: <span className="font-mono">{review.business_id.slice(0, 8)}...</span>
              </Link>
            )}
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <StarRating stars={review.stars} size="sm" />
            <div className="flex items-center text-xs text-muted-foreground">
              <Calendar className="h-3 w-3 mr-1" />
              {review.date ? new Date(review.date).toLocaleDateString() : "No Date"}
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <p className="text-sm text-foreground leading-relaxed mb-4">
          {review.text || "No review text provided."}
        </p>

        {/* --- ANÁLISE IA --- */}
        <div className="mt-4 flex flex-col gap-2 mb-4 bg-slate-50 dark:bg-slate-900 p-4 rounded-md border border-slate-200 dark:border-slate-800">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
            Análise Inteligente BizReview
          </p>
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
            Análise Inteligente BizReview (Dicionário: {catUsada})
          </p>

          {loading ? (
            <span className="text-xs text-muted-foreground animate-pulse">
              A descodificar sentimentos... 🧠
            </span>
          ) : analiseIA && Object.keys(analiseIA).length > 0 ? (
            Object.keys(analiseIA).map((aspeto) => {
               const { score } = analiseIA[aspeto];
               const numEstrelas = Math.round(((score + 1) / 2) * 4 + 1);
               
               return (
                 <div key={aspeto} className="flex items-center gap-2 text-sm">
                   <span className="font-semibold w-32 truncate" title={aspeto}>
                     {aspeto}
                   </span>
                   <div className="flex-1 flex items-center gap-2">
                     <span className="text-amber-500 tracking-tighter">
                       {"⭐".repeat(numEstrelas)}{"☆".repeat(5 - numEstrelas)}
                     </span>
                     <span className="text-xs font-medium text-slate-400">
                       {numEstrelas.toFixed(1)}
                     </span>
                   </div>
                 </div>
               );
            })
          ) : (
            <span className="text-xs text-slate-400 italic">
              Sem aspetos detetados nesta avaliação.
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <Badge variant="secondary" className="flex items-center gap-1">
            <ThumbsUp className="h-3 w-3" />
            <span>Useful: {review.useful || 0}</span>
          </Badge>
          <Badge variant="secondary" className="flex items-center gap-1">
            <Laugh className="h-3 w-3" />
            <span>Funny: {review.funny || 0}</span>
          </Badge>
          <Badge variant="secondary" className="flex items-center gap-1">
            <Sparkles className="h-3 w-3" />
            <span>Cool: {review.cool || 0}</span>
          </Badge>
        </div>
        <div className="mt-3 pt-3 border-t border-border">
          <p className="text-xs text-muted-foreground">
            Review ID: {review.review_id}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}