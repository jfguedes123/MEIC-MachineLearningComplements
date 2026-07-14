"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { User, Sparkles, Network, Zap } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

export function Navigation() {
  const pathname = usePathname()
  const [demoUserId, setDemoUserId] = useState<string | null>(null)

  useEffect(() => {
    // Fetch the dynamic demo user so the profile link is real
    fetch("http://localhost:8000/api/demo_user")
      .then((res) => res.json())
      .then((data) => setDemoUserId(data.user_id))
      .catch((err) => console.error("Failed to fetch demo user:", err))
  }, [])

  const navItems = [
    { href: "/", label: "Recommendations", icon: Sparkles },
    { href: "/community", label: "Communities", icon: Network },
    { href: "/influence", label: "Influence", icon: Zap },
    ...(demoUserId ? [{ href: `/user/${demoUserId}`, label: "My Profile", icon: User }] : []),
  ]

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
            <Sparkles className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="font-bold text-xl text-foreground">BizReview</span>
        </Link>

        <nav className="flex items-center gap-1">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(item.href.split("/").slice(0, 2).join("/")))

            return (
              <Button
                key={item.href}
                variant={isActive ? "secondary" : "ghost"}
                size="sm"
                asChild
              >
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2",
                    isActive && "font-medium"
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  <span className="hidden sm:inline">{item.label}</span>
                </Link>
              </Button>
            )
          })}
        </nav>
      </div>
    </header>
  )
}