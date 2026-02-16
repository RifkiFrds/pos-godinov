"use client"

import { useState, useTransition, useRef } from "react"
import { motion } from "framer-motion"
import {
    Store,
    Save,
    Loader2,
    MapPin,
    Phone,
    ImagePlus,
    X,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { updateStoreSettings } from "@/app/actions/storeSettings"
import { createSupabaseBrowserClient } from "@/lib/supabaseBrowser"

interface StoreProfileFormProps {
    storeId: string
    initialData: {
        store_name: string
        address: string
        phone: string
        logo_url: string | null
    }
}

export function StoreProfileForm({ storeId, initialData }: StoreProfileFormProps) {
    const [storeName, setStoreName] = useState(initialData.store_name)
    const [address, setAddress] = useState(initialData.address)
    const [phone, setPhone] = useState(initialData.phone)
    const [logoUrl, setLogoUrl] = useState(initialData.logo_url)
    const [logoPreview, setLogoPreview] = useState<string | null>(initialData.logo_url)
    const [isUploading, setIsUploading] = useState(false)
    const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null)
    const [isPending, startTransition] = useTransition()
    const fileInputRef = useRef<HTMLInputElement>(null)

    const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        // Validate file
        if (!file.type.startsWith("image/")) {
            setMessage({ text: "Format file harus gambar (JPG, PNG, etc).", type: "error" })
            return
        }
        if (file.size > 2 * 1024 * 1024) {
            setMessage({ text: "Ukuran file maksimal 2MB.", type: "error" })
            return
        }

        // Preview
        const reader = new FileReader()
        reader.onload = (ev) => setLogoPreview(ev.target?.result as string)
        reader.readAsDataURL(file)

        // Upload to Supabase storage
        setIsUploading(true)
        setMessage(null)
        try {
            const supabase = createSupabaseBrowserClient()
            const ext = file.name.split(".").pop()
            const path = `logos/${storeId}.${ext}`

            const { error: uploadError } = await supabase.storage
                .from("store-assets")
                .upload(path, file, { upsert: true })

            if (uploadError) {
                setMessage({ text: "Gagal upload logo: " + uploadError.message, type: "error" })
                setIsUploading(false)
                return
            }

            const { data: publicUrl } = supabase.storage
                .from("store-assets")
                .getPublicUrl(path)

            setLogoUrl(publicUrl.publicUrl)
            setMessage({ text: "Logo berhasil diupload! Klik simpan.", type: "success" })
        } catch {
            setMessage({ text: "Gagal upload logo.", type: "error" })
        } finally {
            setIsUploading(false)
        }
    }

    const handleRemoveLogo = () => {
        setLogoUrl(null)
        setLogoPreview(null)
        if (fileInputRef.current) fileInputRef.current.value = ""
    }

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault()
        setMessage(null)

        startTransition(async () => {
            const result = await updateStoreSettings(storeId, {
                store_name: storeName,
                address,
                phone,
                logo_url: logoUrl,
            })

            if (result.success) {
                setMessage({ text: "Pengaturan toko berhasil disimpan!", type: "success" })
            } else {
                setMessage({ text: result.error ?? "Gagal menyimpan.", type: "error" })
            }
        })
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <Store className="w-5 h-5" />
                    Profil Toko
                </CardTitle>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSave} className="space-y-3">
                    {/* Logo Upload */}
                    <div>
                        <label className="text-xs font-medium text-muted-foreground mb-2 block">
                            Logo Toko
                        </label>
                        <div className="flex items-center gap-4">
                            <div className="relative w-16 h-16 rounded-xl bg-muted flex items-center justify-center overflow-hidden border-2 border-dashed border-border">
                                {logoPreview ? (
                                    <>
                                        <img
                                            src={logoPreview}
                                            alt="Logo toko"
                                            className="w-full h-full object-cover"
                                        />
                                        <button
                                            type="button"
                                            onClick={handleRemoveLogo}
                                            className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center z-10"
                                        >
                                            <X className="w-3 h-3" />
                                        </button>
                                    </>
                                ) : (
                                    <ImagePlus className="w-6 h-6 text-muted-foreground" />
                                )}
                            </div>
                            <div className="flex-1">
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*"
                                    onChange={handleLogoChange}
                                    className="hidden"
                                    id="logo-upload"
                                />
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={isUploading}
                                    className="text-xs"
                                >
                                    {isUploading ? (
                                        <Loader2 className="w-3 h-3 animate-spin mr-1" />
                                    ) : (
                                        <ImagePlus className="w-3 h-3 mr-1" />
                                    )}
                                    {logoPreview ? "Ganti Logo" : "Upload Logo"}
                                </Button>
                                <p className="text-[10px] text-muted-foreground mt-1">Maks. 2MB (JPG, PNG)</p>
                            </div>
                        </div>
                    </div>

                    <div>
                        <label className="text-xs font-medium text-muted-foreground mb-1 block">
                            Nama Toko
                        </label>
                        <Input
                            value={storeName}
                            onChange={(e) => setStoreName(e.target.value)}
                            placeholder="Nama toko Anda"
                            required
                        />
                    </div>
                    <div>
                        <label className="text-xs font-medium text-muted-foreground mb-1 block">
                            <MapPin className="w-3 h-3 inline mr-1" />
                            Alamat
                        </label>
                        <Input
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                            placeholder="Jl. Contoh No. 123"
                        />
                    </div>
                    <div>
                        <label className="text-xs font-medium text-muted-foreground mb-1 block">
                            <Phone className="w-3 h-3 inline mr-1" />
                            Telepon
                        </label>
                        <Input
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="08xx-xxxx-xxxx"
                        />
                    </div>

                    {message && (
                        <motion.p
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className={`text-xs ${message.type === "success" ? "text-success" : "text-destructive"}`}
                        >
                            {message.text}
                        </motion.p>
                    )}

                    <Button type="submit" disabled={isPending || !storeName.trim()} className="w-full">
                        {isPending ? (
                            <Loader2 className="w-4 h-4 animate-spin mr-1.5" />
                        ) : (
                            <Save className="w-4 h-4 mr-1.5" />
                        )}
                        Simpan Pengaturan
                    </Button>
                </form>
            </CardContent>
        </Card>
    )
}
