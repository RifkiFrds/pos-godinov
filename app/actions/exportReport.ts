"use server"

import { createSupabaseServerClient, createSupabaseAdminClient } from "@/lib/supabaseServer"
import { generateExcel, type ExcelReportData } from "@/lib/export/exportExcel"
import { generatePDF, type PDFReportData } from "@/lib/export/exportPDF"

interface ExportFilters {
    storeId: string
    startDate: string
    endDate: string
    paymentMethod: "all" | "cash" | "qris"
    cashierEmail: string // "all" or specific email
}

interface ExportResult {
    success: boolean
    data?: string // base64
    filename?: string
    error?: string
}

export async function exportPOSReport(
    format: "excel" | "pdf",
    filters: ExportFilters
): Promise<ExportResult> {
    try {
        // ── Auth: owner only ──
        const supabase = await createSupabaseServerClient()
        const {
            data: { user },
        } = await supabase.auth.getUser()

        if (!user) return { success: false, error: "Sesi habis. Silakan login ulang." }

        const admin = createSupabaseAdminClient()

        const { data: profile } = await admin
            .from("user_profiles")
            .select("role")
            .eq("id", user.id)
            .eq("store_id", filters.storeId)
            .single()

        if (!profile || profile.role !== "owner") {
            return { success: false, error: "Hanya owner yang dapat mengekspor laporan." }
        }

        // ── Store info ──
        const { data: store } = await admin
            .from("stores")
            .select("name")
            .eq("id", filters.storeId)
            .single()

        const { data: storeSettings } = await admin
            .from("store_settings")
            .select("store_name, address, phone")
            .eq("store_id", filters.storeId)
            .single()

        const storeName = storeSettings?.store_name ?? store?.name ?? "Toko"
        const storeAddress = storeSettings?.address ?? ""
        const storePhone = storeSettings?.phone ?? ""

        // ── Transactions query ──
        let txQuery = admin
            .from("transactions")
            .select("id, total, paid_amount, change_amount, payment_method, created_at, user_id")
            .eq("store_id", filters.storeId)
            .gte("created_at", filters.startDate)
            .lte("created_at", filters.endDate + "T23:59:59.999Z")
            .order("created_at", { ascending: true })

        if (filters.paymentMethod !== "all") {
            txQuery = txQuery.eq("payment_method", filters.paymentMethod)
        }

        const { data: transactions } = await txQuery

        // ── Cashier emails lookup ──
        const userIds = [...new Set((transactions ?? []).map((t) => t.user_id))]
        const userEmailMap = new Map<string, string>()

        if (userIds.length > 0) {
            // Fetch emails from auth.users via admin
            for (const uid of userIds) {
                const { data: authUser } = await admin.auth.admin.getUserById(uid)
                if (authUser?.user?.email) {
                    userEmailMap.set(uid, authUser.user.email)
                }
            }
        }

        // ── Filter by cashier email if specified ──
        let filteredTx = transactions ?? []
        if (filters.cashierEmail !== "all") {
            const targetUserId = [...userEmailMap.entries()].find(
                ([, email]) => email === filters.cashierEmail
            )?.[0]
            if (targetUserId) {
                filteredTx = filteredTx.filter((t) => t.user_id === targetUserId)
            } else {
                filteredTx = []
            }
        }

        // ── Transaction items ──
        const txIds = filteredTx.map((t) => t.id)
        let allItems: Array<{
            transaction_id: string
            product_id: string
            quantity: number
            price: number
            subtotal: number
        }> = []

        if (txIds.length > 0) {
            const { data: items } = await admin
                .from("transaction_items")
                .select("transaction_id, product_id, quantity, price, subtotal")
                .in("transaction_id", txIds)

            allItems = items ?? []
        }

        // ── Product names ──
        const productIds = [...new Set(allItems.map((i) => i.product_id))]
        const productMap = new Map<string, string>()

        if (productIds.length > 0) {
            const { data: products } = await admin
                .from("products")
                .select("id, name")
                .in("id", productIds)

            for (const p of products ?? []) {
                productMap.set(p.id, p.name)
            }
        }

        // ── Calculate summary ──
        const totalRevenue = filteredTx.reduce((s, t) => s + Number(t.total), 0)
        const totalCash = filteredTx.filter((t) => t.payment_method === "cash").reduce((s, t) => s + Number(t.total), 0)
        const totalQRIS = filteredTx.filter((t) => t.payment_method === "qris").reduce((s, t) => s + Number(t.total), 0)
        const totalItemsSold = allItems.reduce((s, i) => s + i.quantity, 0)

        const formattedStartDate = formatDate(filters.startDate)
        const formattedEndDate = formatDate(filters.endDate)

        // ── Build row data ──
        const txRows = filteredTx.map((tx) => {
            const txItems = allItems.filter((i) => i.transaction_id === tx.id)
            const itemNames = txItems
                .map((i) => `${productMap.get(i.product_id) ?? "?"} x${i.quantity}`)
                .join(", ")

            return {
                date: formatDateTime(tx.created_at),
                transactionId: tx.id,
                cashier: userEmailMap.get(tx.user_id) ?? "Unknown",
                paymentMethod: tx.payment_method === "cash" ? "Tunai" : "QRIS",
                items: itemNames,
                total: Number(tx.total),
            }
        })

        const summary = {
            totalTransactions: filteredTx.length,
            totalRevenue,
            totalCash,
            totalQRIS,
            totalItemsSold,
        }

        const dateStr = filters.startDate.replace(/-/g, "")

        // ── Generate file ──
        if (format === "excel") {
            const excelData: ExcelReportData = {
                storeName,
                storeAddress,
                storePhone,
                startDate: formattedStartDate,
                endDate: formattedEndDate,
                summary,
                transactions: txRows,
            }

            const buffer = await generateExcel(excelData)
            return {
                success: true,
                data: buffer.toString("base64"),
                filename: `Laporan_POS_${dateStr}.xlsx`,
            }
        } else {
            const pdfData: PDFReportData = {
                storeName,
                storeAddress,
                storePhone,
                startDate: formattedStartDate,
                endDate: formattedEndDate,
                summary,
                transactions: txRows,
            }

            const buffer = generatePDF(pdfData)
            return {
                success: true,
                data: buffer.toString("base64"),
                filename: `Laporan_POS_${dateStr}.pdf`,
            }
        }
    } catch (err) {
        console.error("Export error:", err)
        return { success: false, error: "Gagal mengekspor laporan." }
    }
}

/** Get unique cashier emails for a store (for filter dropdown) */
export async function getCashierEmails(storeId: string): Promise<string[]> {
    try {
        const supabase = await createSupabaseServerClient()
        const {
            data: { user },
        } = await supabase.auth.getUser()

        if (!user) return []

        const admin = createSupabaseAdminClient()

        // Get all user_profiles for this store
        const { data: profiles } = await admin
            .from("user_profiles")
            .select("id")
            .eq("store_id", storeId)

        const emails: string[] = []
        for (const p of profiles ?? []) {
            const { data: authUser } = await admin.auth.admin.getUserById(p.id)
            if (authUser?.user?.email) {
                emails.push(authUser.user.email)
            }
        }

        return emails
    } catch {
        return []
    }
}

function formatDate(iso: string): string {
    const d = new Date(iso)
    return d.toLocaleDateString("id-ID", { year: "numeric", month: "long", day: "numeric" })
}

function formatDateTime(iso: string): string {
    const d = new Date(iso)
    return d.toLocaleDateString("id-ID", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
    })
}
