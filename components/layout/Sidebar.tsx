"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
    ShoppingCart,
    Package,
    Wallet,
    BarChart3,
    Store,
    LogOut,
    Settings,
} from "lucide-react"
import { cn } from "@/lib/utils"
import Image from "next/image"
import { signOut } from "@/app/actions/auth"

type NavItem = {
    href: string
    label: string
    icon: typeof ShoppingCart
    ownerOnly?: boolean
}

const navItems: NavItem[] = [
    { href: "/dashboard/pos", label: "POS", icon: ShoppingCart },
    { href: "/dashboard/products", label: "Produk", icon: Package, ownerOnly: true },
    { href: "/dashboard/expenses", label: "Pengeluaran", icon: Wallet, ownerOnly: true },
    { href: "/dashboard/reports", label: "Laporan", icon: BarChart3, ownerOnly: true },
    { href: "/dashboard/settings", label: "Pengaturan", icon: Settings, ownerOnly: true },
]

interface SidebarProps {
    storeName?: string
    userEmail?: string
    userRole?: "owner" | "cashier"
    logoUrl?: string
}

export function Sidebar({ storeName, userEmail, userRole, logoUrl }: SidebarProps) {
    const pathname = usePathname()

    const filteredItems = navItems.filter(
        (item) => !item.ownerOnly || userRole === "owner"
    )

    return (
        <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-card border-r border-border">
            {/* Brand */}
            <div className="flex items-center gap-3 h-16 px-6 border-b border-border">
                <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-primary overflow-hidden">
                    {logoUrl ? (
                        <Image
                            src={logoUrl}
                            alt={storeName || "Logo"}
                            fill
                            className="object-cover"
                        />
                    ) : (
                        <Store className="w-5 h-5 text-primary-foreground" />
                    )}
                </div>
                <div className="min-w-0">
                    <h1 className="text-base font-bold text-foreground leading-tight truncate">
                        {storeName ?? "POS Godinov"}
                    </h1>
                    <p className="text-xs text-muted-foreground truncate">
                        {userRole === "owner" ? "Owner" : userRole === "cashier" ? "Kasir" : "Point of Sale"}
                    </p>
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 py-4 px-3 space-y-1">
                {filteredItems.map((item) => {
                    const isActive = pathname === item.href
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150",
                                isActive
                                    ? "bg-primary text-primary-foreground shadow-sm"
                                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                            )}
                        >
                            <item.icon className="w-5 h-5 shrink-0" />
                            {item.label}
                        </Link>
                    )
                })}
            </nav>

            {/* Footer */}
            <div className="px-4 py-4 border-t border-border space-y-3">
                {userEmail && (
                    <p className="text-xs text-muted-foreground truncate">{userEmail}</p>
                )}
                <form action={signOut}>
                    <button
                        type="submit"
                        className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-all"
                    >
                        <LogOut className="w-4 h-4" />
                        Keluar
                    </button>
                </form>
            </div>
        </aside>
    )
}
