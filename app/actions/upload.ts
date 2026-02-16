"use server"

import { createSupabaseServerClient } from "@/lib/supabaseServer"

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"]
const MAX_FILE_SIZE = 2 * 1024 * 1024 // 2MB

/**
 * Upload a product image to Supabase Storage.
 * Returns the public URL on success.
 */
export async function uploadProductImage(
    formData: FormData
): Promise<{ success: boolean; url?: string; error?: string }> {
    try {
        const file = formData.get("file") as File | null

        if (!file) {
            return { success: false, error: "File tidak ditemukan." }
        }

        if (!ALLOWED_TYPES.includes(file.type)) {
            return { success: false, error: "Format file harus JPG, PNG, atau WebP." }
        }

        if (file.size > MAX_FILE_SIZE) {
            return { success: false, error: "Ukuran file maksimal 2MB." }
        }

        const supabase = await createSupabaseServerClient()

        const {
            data: { user },
        } = await supabase.auth.getUser()

        if (!user) {
            return { success: false, error: "Sesi habis. Silakan login ulang." }
        }

        // Generate unique filename
        const ext = file.name.split(".").pop() ?? "jpg"
        const fileName = `${user.id}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`

        const { error: uploadError } = await supabase.storage
            .from("product-images")
            .upload(fileName, file, {
                contentType: file.type,
                upsert: false,
            })

        if (uploadError) {
            console.error("[upload] Error:", uploadError.message)
            return { success: false, error: "Gagal mengupload gambar." }
        }

        const { data: urlData } = supabase.storage
            .from("product-images")
            .getPublicUrl(fileName)

        return { success: true, url: urlData.publicUrl }
    } catch (err) {
        console.error("[upload] Error:", err)
        return { success: false, error: "Gagal mengupload gambar." }
    }
}
