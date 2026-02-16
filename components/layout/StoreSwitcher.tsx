"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { ChevronDown, Check, Plus, Store } from "lucide-react"
import { cn } from "@/lib/utils"
import { switchStore, createStore } from "@/app/actions/stores"

interface StoreInfo {
    id: string
    name: string
    role: "owner" | "cashier"
}

interface StoreSwitcherProps {
    stores: StoreInfo[]
    activeStoreId: string
}

export function StoreSwitcher({ stores, activeStoreId }: StoreSwitcherProps) {
    const router = useRouter()
    const [open, setOpen] = useState(false)
    const [isPending, startTransition] = useTransition()
    const [showCreate, setShowCreate] = useState(false)
    const [newName, setNewName] = useState("")

    const activeStore = stores.find((s) => s.id === activeStoreId)

    const handleSwitch = (storeId: string) => {
        if (storeId === activeStoreId) {
            setOpen(false)
            return
        }

        startTransition(async () => {
            const result = await switchStore(storeId)
            if (result.success) {
                setOpen(false)
                router.refresh()
            }
        })
    }

    const handleCreate = () => {
        if (!newName.trim()) return

        startTransition(async () => {
            const result = await createStore(newName.trim())
            if (result.success && result.storeId) {
                await switchStore(result.storeId)
                setShowCreate(false)
                setNewName("")
                setOpen(false)
                router.refresh()
            }
        })
    }

    return (
        <div className="relative">
            <button
                onClick={() => setOpen(!open)}
                className={cn(
                    "flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm font-medium transition-all",
                    "text-muted-foreground hover:bg-muted hover:text-foreground",
                    open && "bg-muted text-foreground"
                )}
                disabled={isPending}
            >
                <Store className="w-4 h-4 shrink-0" />
                <span className="truncate flex-1 text-left">{activeStore?.name ?? "Toko"}</span>
                <ChevronDown className={cn("w-4 h-4 transition-transform", open && "rotate-180")} />
            </button>

            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        className="absolute left-0 right-0 top-full mt-1 z-50 bg-card border border-border rounded-xl shadow-lg overflow-hidden"
                    >
                        <div className="py-1 max-h-48 overflow-y-auto">
                            {stores.map((store) => (
                                <button
                                    key={store.id}
                                    onClick={() => handleSwitch(store.id)}
                                    className={cn(
                                        "flex items-center gap-2 w-full px-3 py-2 text-sm transition-colors",
                                        store.id === activeStoreId
                                            ? "text-primary font-medium bg-primary/5"
                                            : "text-foreground hover:bg-muted"
                                    )}
                                >
                                    {store.id === activeStoreId ? (
                                        <Check className="w-4 h-4 text-primary" />
                                    ) : (
                                        <div className="w-4" />
                                    )}
                                    <span className="truncate">{store.name}</span>
                                    <span className="text-[10px] text-muted-foreground ml-auto">
                                        {store.role === "owner" ? "Owner" : "Kasir"}
                                    </span>
                                </button>
                            ))}
                        </div>

                        <div className="border-t border-border p-2">
                            {showCreate ? (
                                <div className="flex gap-1">
                                    <input
                                        value={newName}
                                        onChange={(e) => setNewName(e.target.value)}
                                        placeholder="Nama toko baru"
                                        className="flex-1 px-2 py-1.5 text-sm bg-muted rounded-lg outline-none"
                                        autoFocus
                                        onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                                    />
                                    <button
                                        onClick={handleCreate}
                                        disabled={!newName.trim() || isPending}
                                        className="px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/10 rounded-lg transition-colors disabled:opacity-50"
                                    >
                                        Buat
                                    </button>
                                </div>
                            ) : (
                                <button
                                    onClick={() => setShowCreate(true)}
                                    className="flex items-center gap-2 w-full px-2 py-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
                                >
                                    <Plus className="w-4 h-4" />
                                    Buat toko baru
                                </button>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}
