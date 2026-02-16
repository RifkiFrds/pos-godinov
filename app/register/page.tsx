"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { UserPlus, Loader2, Eye, EyeOff, ShoppingBag, CheckCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { signUp } from "@/app/actions/auth"

export default function RegisterPage() {
    const router = useRouter()
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [storeName, setStoreName] = useState("")
    const [showPassword, setShowPassword] = useState(false)
    const [error, setError] = useState("")
    const [isPending, startTransition] = useTransition()

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        setError("")
        startTransition(async () => {
            const result = await signUp({ email, password, storeName })
            if (result.success) {
                // Redirect to login with success indicator
                router.push("/login?registered=1")
            } else {
                setError(result.error ?? "Gagal mendaftar.")
            }
        })
    }

    return (
        <div className="min-h-dvh flex items-center justify-center bg-gradient-to-br from-[#1E3A8A] via-[#1E40AF] to-[#3B82F6] p-4">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className="w-full max-w-sm"
            >
                {/* Brand */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-sm mb-4">
                        <ShoppingBag className="w-8 h-8 text-white" />
                    </div>
                    <h1 className="text-2xl font-bold text-white">POS Godinov</h1>
                    <p className="text-sm text-white/70 mt-1">Buat akun baru</p>
                </div>

                <Card className="shadow-2xl border-0">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-lg">Daftar</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="text-xs font-medium text-muted-foreground mb-1 block">Nama Toko</label>
                                <Input
                                    type="text"
                                    placeholder="Toko Sejahtera"
                                    value={storeName}
                                    onChange={(e) => setStoreName(e.target.value)}
                                    required
                                    autoComplete="organization"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-medium text-muted-foreground mb-1 block">Email</label>
                                <Input
                                    type="email"
                                    placeholder="nama@email.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                    autoComplete="email"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-medium text-muted-foreground mb-1 block">Password</label>
                                <div className="relative">
                                    <Input
                                        type={showPassword ? "text" : "password"}
                                        placeholder="Minimal 6 karakter"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                        minLength={6}
                                        autoComplete="new-password"
                                        className="pr-10"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                                    >
                                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>

                            {error && (
                                <motion.div
                                    initial={{ opacity: 0, y: -4 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="text-sm text-destructive bg-destructive/5 rounded-lg px-3 py-2"
                                >
                                    {error}
                                </motion.div>
                            )}

                            <Button type="submit" disabled={isPending} className="w-full">
                                {isPending ? (
                                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                ) : (
                                    <UserPlus className="w-4 h-4 mr-2" />
                                )}
                                Daftar
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                <p className="text-center text-sm text-white/70 mt-6">
                    Sudah punya akun?{" "}
                    <Link href="/login" className="text-white font-semibold hover:underline">
                        Masuk
                    </Link>
                </p>
            </motion.div>
        </div>
    )
}
