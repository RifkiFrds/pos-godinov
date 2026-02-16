"use client"

import { useState, useTransition, useRef, useEffect } from "react"
import { useRouter } from "next/navigation"
import {
    TrendingUp,
    TrendingDown,
    DollarSign,
    Wallet,
    ShoppingCart,
    BarChart3,
    Download,
    Loader2,
    FileSpreadsheet,
    FileText,
    ChevronDown,
    Filter,
} from "lucide-react"
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    BarChart,
    Bar,
    Legend,
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { formatCurrency } from "@/lib/utils"
import { exportPOSReport } from "@/app/actions/exportReport"
import type {
    DashboardMetrics,
    RevenueByDay,
    ExpenseByCategory,
    BestSeller,
} from "@/app/actions/reports"

interface ReportsClientProps {
    storeId: string
    cashierEmails: string[]
    metrics: DashboardMetrics | null
    revenueByDay: RevenueByDay[]
    expenseByCategory: ExpenseByCategory[]
    bestSellers: BestSeller[]
    initialFilters: {
        startDate: string
        endDate: string
        paymentMethod: "all" | "cash" | "qris"
        cashierFilter: string
    }
}

const PIE_COLORS = ["#1E3A8A", "#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899"]

function downloadBase64(data: string, filename: string, mime: string) {
    const byteCharacters = atob(data)
    const byteNumbers = new Array(byteCharacters.length)
    for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i)
    }
    const blob = new Blob([new Uint8Array(byteNumbers)], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
}

export function ReportsClient({
    storeId,
    cashierEmails,
    metrics,
    revenueByDay,
    expenseByCategory,
    bestSellers,
    initialFilters,
}: ReportsClientProps) {
    const router = useRouter()
    const [isExporting, startExport] = useTransition()
    const [isFiltering, startFilter] = useTransition()

    // State initialized from URL params (via props)
    const [startDate, setStartDate] = useState(initialFilters.startDate)
    const [endDate, setEndDate] = useState(initialFilters.endDate)
    const [paymentMethod, setPaymentMethod] = useState<"all" | "cash" | "qris">(initialFilters.paymentMethod)
    const [cashierFilter, setCashierFilter] = useState(initialFilters.cashierFilter)

    const [dropdownOpen, setDropdownOpen] = useState(false)
    const dropdownRef = useRef<HTMLDivElement>(null)

    // Close dropdown on outside click
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setDropdownOpen(false)
            }
        }
        document.addEventListener("mousedown", handler)
        return () => document.removeEventListener("mousedown", handler)
    }, [])

    const handleApplyFilter = () => {
        startFilter(() => {
            const params = new URLSearchParams()
            params.set("start", startDate)
            params.set("end", endDate)
            if (paymentMethod !== "all") params.set("payment", paymentMethod)
            if (cashierFilter !== "all") params.set("cashier", cashierFilter)

            router.push(`?${params.toString()}`)
        })
    }

    const handleExport = (format: "excel" | "pdf") => {
        setDropdownOpen(false)
        startExport(async () => {
            const result = await exportPOSReport(format, {
                storeId,
                startDate,
                endDate,
                paymentMethod,
                cashierEmail: cashierFilter,
            })
            if (result.success && result.data) {
                const mime =
                    format === "excel"
                        ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                        : "application/pdf"
                downloadBase64(result.data, result.filename ?? `laporan.${format === "excel" ? "xlsx" : "pdf"}`, mime)
            }
        })
    }

    const m = metrics ?? {
        totalRevenue: 0,
        totalExpense: 0,
        grossProfit: 0,
        netProfit: 0,
        transactionsToday: 0,
    }

    const metricCards = [
        {
            label: "Total Pendapatan",
            value: formatCurrency(m.totalRevenue),
            icon: DollarSign,
            color: "text-primary",
            bg: "bg-primary/5",
        },
        {
            label: "Total Pengeluaran",
            value: formatCurrency(m.totalExpense),
            icon: Wallet,
            color: "text-destructive",
            bg: "bg-destructive/5",
        },
        {
            label: "Laba Kotor",
            value: formatCurrency(m.grossProfit),
            icon: TrendingUp,
            color: "text-success",
            bg: "bg-success/5",
        },
        {
            label: "Laba Bersih",
            value: formatCurrency(m.netProfit),
            icon: m.netProfit >= 0 ? TrendingUp : TrendingDown,
            color: m.netProfit >= 0 ? "text-success" : "text-destructive",
            bg: m.netProfit >= 0 ? "bg-success/5" : "bg-destructive/5",
        },
        {
            label: "Transaksi Hari Ini",
            value: String(m.transactionsToday),
            icon: ShoppingCart,
            color: "text-primary",
            bg: "bg-primary/5",
        },
    ]

    return (
        <div className="p-4 lg:p-6 space-y-6">
            {/* Header */}
            <div className="flex flex-col gap-4">
                <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
                    <div>
                        <h1 className="text-xl font-bold text-foreground">Laporan & Analitik</h1>
                        <p className="text-sm text-muted-foreground">Ringkasan performa bisnis</p>
                    </div>

                    {/* Export Dropdown */}
                    <div className="relative" ref={dropdownRef}>
                        <Button
                            onClick={() => setDropdownOpen(!dropdownOpen)}
                            disabled={isExporting}
                            size="sm"
                            className="gap-1.5"
                        >
                            {isExporting ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <Download className="w-4 h-4" />
                            )}
                            Export
                            <ChevronDown className="w-3.5 h-3.5" />
                        </Button>

                        {dropdownOpen && (
                            <div className="absolute right-0 top-full mt-1 w-44 bg-card border border-border rounded-xl shadow-lg z-50 overflow-hidden">
                                <button
                                    onClick={() => handleExport("excel")}
                                    className="flex items-center gap-2.5 w-full px-3 py-2.5 text-sm text-foreground hover:bg-muted transition-colors"
                                >
                                    <FileSpreadsheet className="w-4 h-4 text-green-600" />
                                    Export Excel
                                </button>
                                <button
                                    onClick={() => handleExport("pdf")}
                                    className="flex items-center gap-2.5 w-full px-3 py-2.5 text-sm text-foreground hover:bg-muted transition-colors"
                                >
                                    <FileText className="w-4 h-4 text-red-500" />
                                    Export PDF
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Filters Bar */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 items-end">
                    <div className="flex flex-col gap-1">
                        <label className="text-[10px] font-medium text-muted-foreground">Dari</label>
                        <Input
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="h-9 text-xs"
                        />
                    </div>

                    <div className="flex flex-col gap-1">
                        <label className="text-[10px] font-medium text-muted-foreground">Sampai</label>
                        <Input
                            type="date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            className="h-9 text-xs"
                        />
                    </div>

                    <div className="flex flex-col gap-1">
                        <label className="text-[10px] font-medium text-muted-foreground">Pembayaran</label>
                        <select
                            value={paymentMethod}
                            onChange={(e) => setPaymentMethod(e.target.value as "all" | "cash" | "qris")}
                            className="h-9 text-xs px-3 rounded-lg border border-border bg-card text-foreground"
                        >
                            <option value="all">Semua</option>
                            <option value="cash">Tunai</option>
                            <option value="qris">QRIS</option>
                        </select>
                    </div>

                    {cashierEmails.length > 1 ? (
                        <div className="flex flex-col gap-1">
                            <label className="text-[10px] font-medium text-muted-foreground">Kasir</label>
                            <select
                                value={cashierFilter}
                                onChange={(e) => setCashierFilter(e.target.value)}
                                className="h-9 text-xs px-3 rounded-lg border border-border bg-card text-foreground"
                            >
                                <option value="all">Semua Kasir</option>
                                {cashierEmails.map((email) => (
                                    <option key={email} value={email}>
                                        {email}
                                    </option>
                                ))}
                            </select>
                        </div>
                    ) : (
                        <div className="hidden md:block"></div>
                    )}

                    <Button
                        onClick={handleApplyFilter}
                        disabled={isFiltering}
                        size="sm"
                        variant="secondary"
                        className="gap-2 h-9"
                    >
                        {isFiltering ? <Loader2 className="w-3 h-3 animate-spin" /> : <Filter className="w-3 h-3" />}
                        Terapkan
                    </Button>
                </div>
            </div>

            {/* Metric Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                {metricCards.map((card) => (
                    <Card key={card.label}>
                        <CardContent className="p-4">
                            <div className="flex items-center gap-3">
                                <div className={`flex items-center justify-center w-10 h-10 rounded-xl ${card.bg} shrink-0`}>
                                    <card.icon className={`w-5 h-5 ${card.color}`} />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium truncate">{card.label}</p>
                                    <p className="text-lg font-bold text-foreground truncate">{card.value}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Charts Row 1 */}
            <div className="grid lg:grid-cols-2 gap-4">
                {/* Revenue Line Chart */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm flex items-center gap-2">
                            <TrendingUp className="w-4 h-4 text-primary" />
                            Pendapatan per Hari
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {revenueByDay.length > 0 ? (
                            <ResponsiveContainer width="100%" height={280}>
                                <LineChart data={revenueByDay}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                                    <XAxis
                                        dataKey="date"
                                        tick={{ fontSize: 11 }}
                                        tickFormatter={(v: string) => {
                                            const d = new Date(v)
                                            return `${d.getDate()}/${d.getMonth() + 1}`
                                        }}
                                    />
                                    <YAxis tick={{ fontSize: 11 }} tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k`} />
                                    <Tooltip
                                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                        formatter={(value: any) => [formatCurrency(Number(value ?? 0)), "Pendapatan"]}
                                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                        labelFormatter={(label: any) => new Date(String(label)).toLocaleDateString("id-ID")}
                                    />
                                    <Line
                                        type="monotone"
                                        dataKey="revenue"
                                        stroke="#1E3A8A"
                                        strokeWidth={2}
                                        dot={{ r: 3, fill: "#1E3A8A" }}
                                        activeDot={{ r: 5 }}
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex items-center justify-center h-[280px] text-muted-foreground text-sm">
                                Belum ada data
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Expense Pie Chart */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm flex items-center gap-2">
                            <Wallet className="w-4 h-4 text-destructive" />
                            Pengeluaran per Kategori
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {expenseByCategory.length > 0 ? (
                            <ResponsiveContainer width="100%" height={280}>
                                <PieChart>
                                    <Pie
                                        data={expenseByCategory}
                                        dataKey="amount"
                                        nameKey="category"
                                        cx="50%"
                                        cy="50%"
                                        outerRadius={100}
                                        innerRadius={50}
                                        paddingAngle={2}
                                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                        label={(props: any) => {
                                            const name = String(props.name ?? props.category ?? "")
                                            const pct = Number(props.percent ?? 0)
                                            return `${name} (${(pct * 100).toFixed(0)}%)`
                                        }}
                                    >
                                        {expenseByCategory.map((_, index) => (
                                            <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                                        ))}
                                    </Pie>
                                    {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                                    <Tooltip formatter={(value: any) => [formatCurrency(Number(value ?? 0)), "Jumlah"]} />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex items-center justify-center h-[280px] text-muted-foreground text-sm">
                                Belum ada data
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Best Sellers */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-sm flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 text-success" />
                        Produk Terlaris
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {bestSellers.length > 0 ? (
                        <ResponsiveContainer width="100%" height={320}>
                            <BarChart data={bestSellers} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                                <XAxis type="number" tick={{ fontSize: 11 }} />
                                <YAxis
                                    type="category"
                                    dataKey="name"
                                    tick={{ fontSize: 11 }}
                                    width={120}
                                />
                                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                                <Tooltip formatter={(value: any) => [value, "Terjual"]} />
                                <Legend />
                                <Bar dataKey="quantity" name="Qty Terjual" fill="#1E3A8A" radius={[0, 4, 4, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="flex items-center justify-center h-[320px] text-muted-foreground text-sm">
                            Belum ada data
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
