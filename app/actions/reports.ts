"use server"

import { createSupabaseAdminClient } from "@/lib/supabaseServer"

export interface DashboardMetrics {
    totalRevenue: number
    totalExpense: number
    grossProfit: number
    netProfit: number
    transactionsToday: number
}

export interface RevenueByDay {
    date: string
    revenue: number
}

export interface ExpenseByCategory {
    category: string
    amount: number
}

export interface BestSeller {
    name: string
    quantity: number
    revenue: number
}

export interface ReportsFilter {
    startDate: string
    endDate: string
    paymentMethod?: "all" | "cash" | "qris"
    cashierId?: string // user_id
}

export async function getDashboardMetrics(
    storeId: string,
    filter?: ReportsFilter
): Promise<{ data: DashboardMetrics | null; error?: string }> {
    try {
        const supabase = createSupabaseAdminClient()

        let txQuery = supabase
            .from("transactions")
            .select("id, total, created_at")
            .eq("store_id", storeId)

        if (filter) {
            txQuery = txQuery
                .gte("created_at", filter.startDate)
                .lte("created_at", filter.endDate + "T23:59:59.999Z")

            if (filter.paymentMethod && filter.paymentMethod !== "all") {
                txQuery = txQuery.eq("payment_method", filter.paymentMethod)
            }
            if (filter.cashierId) {
                txQuery = txQuery.eq("user_id", filter.cashierId)
            }
        }

        const { data: txData } = await txQuery
        const totalRevenue = txData?.reduce((sum, t) => sum + Number(t.total), 0) ?? 0
        const validTxIds = new Set(txData?.map((t) => t.id) ?? [])

        let expQuery = supabase
            .from("expenses")
            .select("amount")
            .eq("store_id", storeId)

        if (filter) {
            expQuery = expQuery
                .gte("created_at", filter.startDate)
                .lte("created_at", filter.endDate + "T23:59:59.999Z")
        }

        const { data: expData } = await expQuery
        const totalExpense = expData?.reduce((sum, e) => sum + Number(e.amount), 0) ?? 0

        let grossProfit = 0
        if (validTxIds.size > 0) {
            const { data: itemData } = await supabase
                .from("transaction_items")
                .select("price, cost_price, quantity, transaction_id")
                .in("transaction_id", Array.from(validTxIds))

            grossProfit = (itemData ?? []).reduce(
                (sum, i) => sum + (Number(i.price) - Number(i.cost_price)) * i.quantity,
                0
            )
        }

        const netProfit = totalRevenue - totalExpense

        const today = new Date()
        today.setHours(0, 0, 0, 0)
        let todayQuery = supabase
            .from("transactions")
            .select("*", { count: "exact", head: true })
            .eq("store_id", storeId)
            .gte("created_at", today.toISOString())

        if (filter?.paymentMethod && filter.paymentMethod !== "all") {
            todayQuery = todayQuery.eq("payment_method", filter.paymentMethod)
        }
        if (filter?.cashierId) {
            todayQuery = todayQuery.eq("user_id", filter.cashierId)
        }

        const { count } = await todayQuery

        return {
            data: {
                totalRevenue,
                totalExpense,
                grossProfit,
                netProfit,
                transactionsToday: count ?? 0,
            },
        }
    } catch (err) {
        return { data: null, error: "Gagal memuat metrik." }
    }
}

export async function getRevenueByDay(
    storeId: string,
    filter?: ReportsFilter
): Promise<{ data: RevenueByDay[]; error?: string }> {
    try {
        const supabase = createSupabaseAdminClient()

        let query = supabase
            .from("transactions")
            .select("total, created_at")
            .eq("store_id", storeId)
            .order("created_at")

        if (filter) {
            query = query
                .gte("created_at", filter.startDate)
                .lte("created_at", filter.endDate + "T23:59:59.999Z")

            if (filter.paymentMethod && filter.paymentMethod !== "all") {
                query = query.eq("payment_method", filter.paymentMethod)
            }
            if (filter.cashierId) {
                query = query.eq("user_id", filter.cashierId)
            }
        } else {
            const since = new Date()
            since.setDate(since.getDate() - 30)
            query = query.gte("created_at", since.toISOString())
        }

        const { data, error } = await query

        if (error) return { data: [], error: error.message }

        const grouped = new Map<string, number>()
        for (const tx of data ?? []) {
            const date = new Date(tx.created_at).toISOString().split("T")[0]
            grouped.set(date, (grouped.get(date) ?? 0) + Number(tx.total))
        }

        const result: RevenueByDay[] = Array.from(grouped.entries())
            .map(([date, revenue]) => ({ date, revenue }))
            .sort((a, b) => a.date.localeCompare(b.date))

        return { data: result }
    } catch {
        return { data: [], error: "Gagal memuat data pendapatan." }
    }
}

export async function getExpenseByCategory(
    storeId: string,
    filter?: ReportsFilter
): Promise<{ data: ExpenseByCategory[]; error?: string }> {
    try {
        const supabase = createSupabaseAdminClient()

        let query = supabase
            .from("expenses")
            .select("category, amount")
            .eq("store_id", storeId)

        if (filter) {
            query = query
                .gte("created_at", filter.startDate)
                .lte("created_at", filter.endDate + "T23:59:59.999Z")
        }

        const { data, error } = await query

        if (error) return { data: [], error: error.message }

        const grouped = new Map<string, number>()
        for (const exp of data ?? []) {
            grouped.set(exp.category, (grouped.get(exp.category) ?? 0) + Number(exp.amount))
        }

        const result: ExpenseByCategory[] = Array.from(grouped.entries()).map(
            ([category, amount]) => ({ category, amount })
        )

        return { data: result }
    } catch {
        return { data: [], error: "Gagal memuat data pengeluaran." }
    }
}

export async function getBestSellers(
    storeId: string,
    filter?: ReportsFilter
): Promise<{ data: BestSeller[]; error?: string }> {
    try {
        const supabase = createSupabaseAdminClient()

        let txQuery = supabase
            .from("transactions")
            .select("id")
            .eq("store_id", storeId)

        if (filter) {
            txQuery = txQuery
                .gte("created_at", filter.startDate)
                .lte("created_at", filter.endDate + "T23:59:59.999Z")

            if (filter.paymentMethod && filter.paymentMethod !== "all") {
                txQuery = txQuery.eq("payment_method", filter.paymentMethod)
            }
            if (filter.cashierId) {
                txQuery = txQuery.eq("user_id", filter.cashierId)
            }
        }

        const { data: txs } = await txQuery
        const txIds = txs?.map((t) => t.id) ?? []

        if (txIds.length === 0) return { data: [] }

        const { data: items, error } = await supabase
            .from("transaction_items")
            .select("product_id, quantity, subtotal")
            .in("transaction_id", txIds)

        if (error) return { data: [], error: error.message }

        const productMap = new Map<string, { quantity: number; revenue: number }>()
        for (const item of items ?? []) {
            const existing = productMap.get(item.product_id) ?? { quantity: 0, revenue: 0 }
            productMap.set(item.product_id, {
                quantity: existing.quantity + item.quantity,
                revenue: existing.revenue + Number(item.subtotal),
            })
        }

        const productIds = Array.from(productMap.keys())
        if (productIds.length > 0) {
            const { data: products } = await supabase
                .from("products")
                .select("id, name")
                .in("id", productIds)

            const nameMap = new Map(products?.map((p) => [p.id, p.name]) ?? [])

            const result: BestSeller[] = Array.from(productMap.entries())
                .map(([id, stats]) => ({
                    name: nameMap.get(id) ?? "Unknown",
                    quantity: stats.quantity,
                    revenue: stats.revenue,
                }))
                .sort((a, b) => b.quantity - a.quantity)
                .slice(0, 10)

            return { data: result }
        }

        return { data: [] }
    } catch {
        return { data: [], error: "Gagal memuat produk terlaris." }
    }
}

export async function getCashierIdByEmail(storeId: string, email: string): Promise<string | undefined> {
    try {
        const supabase = createSupabaseAdminClient()

        // Find user by profile + email lookup via admin
        // Since we can't query auth.users by email directly easily without listUsers
        // We iterate profiles for this store
        const { data: profiles } = await supabase
            .from("user_profiles")
            .select("id")
            .eq("store_id", storeId)

        if (!profiles) return undefined

        for (const p of profiles) {
            const { data: authUser } = await supabase.auth.admin.getUserById(p.id)
            if (authUser?.user?.email === email) {
                return p.id
            }
        }
        return undefined
    } catch {
        return undefined
    }
}
