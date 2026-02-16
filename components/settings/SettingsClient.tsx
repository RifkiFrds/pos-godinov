"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import {
    Users,
    UserPlus,
    Trash2,
    Loader2,
    Shield,
    ShieldCheck,
    LogOut,
    Eye,
    EyeOff,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { signOut, createCashierAccount } from "@/app/actions/auth"
import { removeTeamMember } from "@/app/actions/invites"
import { StoreProfileForm } from "./StoreProfileForm"
import { CategoryManager } from "./CategoryManager"
import type { Database } from "@/types/database.types"

type Category = Database["public"]["Tables"]["categories"]["Row"]

interface TeamMember {
    id: string
    email: string
    role: "owner" | "cashier"
}

interface SettingsClientProps {
    storeName: string
    storeId: string
    userId: string
    userRole: "owner" | "cashier"
    userEmail: string
    teamMembers: TeamMember[]
    storeSettings: {
        store_name: string
        address: string
        phone: string
        logo_url: string | null
    }
    categories: Category[]
}

export function SettingsClient({
    storeName,
    storeId,
    userId,
    userRole,
    userEmail,
    teamMembers: initialMembers,
    storeSettings,
    categories,
}: SettingsClientProps) {
    const router = useRouter()
    const [members, setMembers] = useState(initialMembers)
    const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null)
    const [isPending, startTransition] = useTransition()

    // Cashier creation form state
    const [cashierName, setCashierName] = useState("")
    const [cashierEmail, setCashierEmail] = useState("")
    const [cashierPassword, setCashierPassword] = useState("")
    const [showPassword, setShowPassword] = useState(false)

    const isOwner = userRole === "owner"

    const handleCreateCashier = (e: React.FormEvent) => {
        e.preventDefault()
        if (!cashierName.trim() || !cashierEmail.trim() || !cashierPassword.trim()) return
        setMessage(null)

        startTransition(async () => {
            const result = await createCashierAccount({
                name: cashierName.trim(),
                email: cashierEmail.trim(),
                password: cashierPassword,
                storeId,
            })
            if (result.success) {
                setMessage({ text: result.message ?? "Akun kasir berhasil dibuat!", type: "success" })
                setCashierName("")
                setCashierEmail("")
                setCashierPassword("")
                router.refresh()
            } else {
                setMessage({ text: result.error ?? "Gagal membuat akun kasir.", type: "error" })
            }
        })
    }

    const handleRemove = (memberId: string) => {
        startTransition(async () => {
            const result = await removeTeamMember({ userId: memberId, storeId })
            if (result.success) {
                setMembers((prev) => prev.filter((m) => m.id !== memberId))
            }
        })
    }

    return (
        <div className="p-4 lg:p-6 space-y-6 max-w-2xl">
            <div>
                <h1 className="text-2xl font-bold text-foreground">Pengaturan</h1>
                <p className="text-sm text-muted-foreground mt-1">Kelola toko dan tim Anda</p>
            </div>

            {/* Store Profile */}
            {isOwner && (
                <StoreProfileForm storeId={storeId} initialData={storeSettings} />
            )}

            {/* Category Management */}
            {isOwner && (
                <CategoryManager storeId={storeId} initialCategories={categories} />
            )}

            {/* Team Members */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                        <Users className="w-5 h-5" />
                        Tim ({members.length})
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                    <AnimatePresence>
                        {members.map((member) => (
                            <motion.div
                                key={member.id}
                                layout
                                initial={{ opacity: 0, y: -8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                className="flex items-center gap-3 py-2"
                            >
                                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-muted">
                                    {member.role === "owner" ? (
                                        <ShieldCheck className="w-4 h-4 text-primary" />
                                    ) : (
                                        <Shield className="w-4 h-4 text-muted-foreground" />
                                    )}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium truncate">{member.email}</p>
                                    <Badge variant={member.role === "owner" ? "default" : "secondary"} className="text-[10px]">
                                        {member.role === "owner" ? "Owner" : "Kasir"}
                                    </Badge>
                                </div>
                                {isOwner && member.id !== userId && (
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => handleRemove(member.id)}
                                        disabled={isPending}
                                        className="text-destructive hover:text-destructive"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </Button>
                                )}
                            </motion.div>
                        ))}
                    </AnimatePresence>

                    {/* Create Cashier Form (Owner only) */}
                    {isOwner && (
                        <>
                            <Separator />
                            <div className="space-y-3">
                                <p className="text-sm font-medium text-foreground">Buat Akun Kasir</p>
                                <form onSubmit={handleCreateCashier} className="space-y-3">
                                    <Input
                                        type="text"
                                        placeholder="Nama kasir"
                                        value={cashierName}
                                        onChange={(e) => setCashierName(e.target.value)}
                                        required
                                        className="text-sm"
                                    />
                                    <Input
                                        type="email"
                                        placeholder="Email kasir"
                                        value={cashierEmail}
                                        onChange={(e) => setCashierEmail(e.target.value)}
                                        required
                                        className="text-sm"
                                    />
                                    <div className="relative">
                                        <Input
                                            type={showPassword ? "text" : "password"}
                                            placeholder="Password (min. 6 karakter)"
                                            value={cashierPassword}
                                            onChange={(e) => setCashierPassword(e.target.value)}
                                            required
                                            minLength={6}
                                            className="text-sm pr-10"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                                        >
                                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                        </button>
                                    </div>
                                    <Button type="submit" disabled={isPending} size="sm" className="w-full">
                                        {isPending ? (
                                            <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                        ) : (
                                            <UserPlus className="w-4 h-4 mr-2" />
                                        )}
                                        Buat Akun Kasir
                                    </Button>
                                </form>
                                {message && (
                                    <motion.p
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        className={`text-xs ${message.type === "success" ? "text-success" : "text-destructive"}`}
                                    >
                                        {message.text}
                                    </motion.p>
                                )}
                            </div>
                        </>
                    )}
                </CardContent>
            </Card>

            {/* Account */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Akun</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                    <div>
                        <p className="text-xs text-muted-foreground">Email</p>
                        <p className="text-sm font-medium">{userEmail}</p>
                    </div>
                    <div>
                        <p className="text-xs text-muted-foreground">Role</p>
                        <Badge variant={userRole === "owner" ? "default" : "secondary"}>
                            {userRole === "owner" ? "Owner" : "Kasir"}
                        </Badge>
                    </div>
                    <Separator />
                    <form action={signOut}>
                        <Button variant="outline" type="submit" className="text-destructive hover:text-destructive">
                            <LogOut className="w-4 h-4 mr-2" />
                            Keluar dari Akun
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </div>
    )
}
