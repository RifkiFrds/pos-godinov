import {
    getDashboardMetrics,
    getRevenueByDay,
    getExpenseByCategory,
    getBestSellers,
    getCashierIdByEmail,
    type ReportsFilter,
} from "@/app/actions/reports"
import { getCashierEmails } from "@/app/actions/exportReport"
import { ReportsClient } from "@/components/reports/ReportsClient"
import { getSessionOrRedirect } from "@/lib/auth"

interface ReportsPageProps {
    searchParams: Promise<{ [key: string]: string | undefined }>
}

export default async function ReportsPage(props: ReportsPageProps) {
    const session = await getSessionOrRedirect()
    const searchParams = await props.searchParams

    const today = new Date().toISOString().split("T")[0]
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]

    const startDate = searchParams.start ?? thirtyDaysAgo
    const endDate = searchParams.end ?? today
    const paymentMethod = (searchParams.payment as "all" | "cash" | "qris") ?? "all"
    const cashierEmail = searchParams.cashier ?? "all"

    let cashierId: string | undefined = undefined
    if (cashierEmail !== "all") {
        cashierId = await getCashierIdByEmail(session.store.id, cashierEmail)
    }

    const filter: ReportsFilter = {
        startDate,
        endDate,
        paymentMethod,
        cashierId,
    }

    const [metrics, revenueByDay, expenseByCategory, bestSellers, cashierEmails] = await Promise.all([
        getDashboardMetrics(session.store.id, filter),
        getRevenueByDay(session.store.id, filter),
        getExpenseByCategory(session.store.id, filter),
        getBestSellers(session.store.id, filter),
        getCashierEmails(session.store.id),
    ])

    return (
        <ReportsClient
            storeId={session.store.id}
            cashierEmails={cashierEmails}
            metrics={metrics.data}
            revenueByDay={revenueByDay.data}
            expenseByCategory={expenseByCategory.data}
            bestSellers={bestSellers.data}
            initialFilters={{
                startDate,
                endDate,
                paymentMethod,
                cashierFilter: cashierEmail,
            }}
        />
    )
}
