"use client"

import Link from "next/link"
import { User as UserIcon, FileText, Calendar } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import type { User } from "@/lib/types"

interface UserCardProps {
  user: User
  compact?: boolean
}

export function UserCard({ user, compact = false }: UserCardProps) {
  const initials = user.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)

  if (compact) {
    return (
      <Link href={`/user/${user.user_id}`}>
        <Card className="transition-all hover:shadow-md hover:border-primary cursor-pointer">
          <CardContent className="p-3">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10">
                <AvatarFallback className="bg-primary text-primary-foreground text-sm">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="font-medium text-foreground truncate">{user.name}</p>
                <p className="text-xs text-muted-foreground">
                  {user.review_count} reviews
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </Link>
    )
  }

  return (
    <Link href={`/user/${user.user_id}`}>
      <Card className="transition-all hover:shadow-md hover:border-primary cursor-pointer">
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            <Avatar className="h-14 w-14">
              <AvatarFallback className="bg-primary text-primary-foreground text-lg">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-foreground truncate">{user.name}</p>
              <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <FileText className="h-3.5 w-3.5" />
                  {user.review_count} reviews
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  Since {new Date(user.yelping_since).getFullYear()}
                </span>
              </div>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-3">
            User ID: {user.user_id}
          </p>
        </CardContent>
      </Card>
    </Link>
  )
}
