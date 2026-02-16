"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
    ShoppingCart,
    Package,
    Wallet,
    BarChart3,
    Settings,
} from "lucide-react"
import { cn } from "@/lib/utils"

type NavItem = {
    href: string
    label: string
    icon: typeof ShoppingCart
    ownerOnly?: boolean
}

const navItems: NavItem[] = [
    { href: "/dashboard/pos", label: "POS", icon: ShoppingCart },
    { href: "/dashboard/products", label: "Produk", icon: Package, ownerOnly: true },
    { href: "/dashboard/expenses", label: "Biaya", icon: Wallet, ownerOnly: true },
    { href: "/dashboard/reports", label: "Laporan", icon: BarChart3, ownerOnly: true },
    { href: "/dashboard/settings", label: "Lainnya", icon: Settings, ownerOnly: true },
]

interface MobileNavProps {
    userRole?: "owner" | "cashier"
}

export function MobileNav({ userRole }: MobileNavProps) {
    const pathname = usePathname()

    const filteredItems = navItems.filter(
        (item) => !item.ownerOnly || userRole === "owner"
    )

    return (
        <nav className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-card/95 backdrop-blur-md border-t border-border safe-area-bottom">
            <div className="flex items-center justify-around h-16 px-2">
                {filteredItems.map((item) => {
                    const isActive = pathname === item.href
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                "flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-all duration-150 min-w-[56px]",
                                isActive
                                    ? "text-primary"
                                    : "text-muted-foreground"
                            )}
                        >
                            <item.icon className={cn("w-5 h-5", isActive && "stroke-[2.5]")} />
                            <span className={cn("text-[10px]", isActive ? "font-semibold" : "font-medium")}>
                                {item.label}
                            </span>
                        </Link>
                    )
                })}
            </div>
        </nav>
    )
}
