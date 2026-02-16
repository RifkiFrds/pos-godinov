import { jsPDF } from "jspdf"
import autoTable from "jspdf-autotable"

export interface PDFReportData {
    storeName: string
    storeAddress: string
    storePhone: string
    startDate: string
    endDate: string
    summary: {
        totalTransactions: number
        totalRevenue: number
        totalCash: number
        totalQRIS: number
        totalItemsSold: number
    }
    transactions: Array<{
        date: string
        transactionId: string
        cashier: string
        paymentMethod: string
        total: number
    }>
}

function formatIDR(value: number): string {
    return "Rp " + value.toLocaleString("id-ID")
}

export function generatePDF(data: PDFReportData): Buffer {
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" })
    const pageWidth = doc.internal.pageSize.getWidth()
    const margin = 16

    // ──────────  COLORS  ──────────
    const primary: [number, number, number] = [30, 58, 138]    // #1E3A8A
    const dark: [number, number, number] = [33, 33, 33]
    const muted: [number, number, number] = [120, 120, 120]
    const green: [number, number, number] = [22, 163, 74]

    let y = margin

    // ──────────  HEADER BAR  ──────────
    doc.setFillColor(...primary)
    doc.rect(0, 0, pageWidth, 42, "F")

    // Store name
    doc.setFont("helvetica", "bold")
    doc.setFontSize(20)
    doc.setTextColor(255, 255, 255)
    doc.text(data.storeName, pageWidth / 2, 16, { align: "center" })

    // Address + phone
    doc.setFont("helvetica", "normal")
    doc.setFontSize(9)
    doc.setTextColor(200, 210, 240)
    doc.text(`${data.storeAddress} | ${data.storePhone}`, pageWidth / 2, 24, { align: "center" })

    // Report title
    doc.setFont("helvetica", "bold")
    doc.setFontSize(11)
    doc.setTextColor(255, 255, 255)
    doc.text("LAPORAN TRANSAKSI", pageWidth / 2, 34, { align: "center" })

    // Date range subtitle
    doc.setFont("helvetica", "normal")
    doc.setFontSize(8)
    doc.setTextColor(180, 195, 230)
    doc.text(`${data.startDate} — ${data.endDate}`, pageWidth / 2, 40, { align: "center" })

    y = 52

    // ──────────  SUMMARY BOXES  ──────────
    const boxWidth = (pageWidth - margin * 2 - 8 * 2) / 3
    const boxHeight = 22
    const summaryItems = [
        { label: "Total Transaksi", value: String(data.summary.totalTransactions) },
        { label: "Total Pendapatan", value: formatIDR(data.summary.totalRevenue) },
        { label: "Total Item Terjual", value: String(data.summary.totalItemsSold) },
    ]

    summaryItems.forEach((item, idx) => {
        const x = margin + idx * (boxWidth + 8)
        // Box background
        doc.setFillColor(240, 244, 255)
        doc.roundedRect(x, y, boxWidth, boxHeight, 3, 3, "F")
        // Border
        doc.setDrawColor(210, 218, 240)
        doc.setLineWidth(0.3)
        doc.roundedRect(x, y, boxWidth, boxHeight, 3, 3, "S")
        // Label
        doc.setFont("helvetica", "normal")
        doc.setFontSize(7.5)
        doc.setTextColor(...muted)
        doc.text(item.label, x + boxWidth / 2, y + 8, { align: "center" })
        // Value
        doc.setFont("helvetica", "bold")
        doc.setFontSize(12)
        doc.setTextColor(...dark)
        doc.text(item.value, x + boxWidth / 2, y + 17, { align: "center" })
    })

    y += boxHeight + 6

    // Second row: Cash & QRIS
    const box2Width = (pageWidth - margin * 2 - 8) / 2
    const cashQris = [
        { label: "Total Tunai", value: formatIDR(data.summary.totalCash) },
        { label: "Total QRIS", value: formatIDR(data.summary.totalQRIS) },
    ]

    cashQris.forEach((item, idx) => {
        const x = margin + idx * (box2Width + 8)
        doc.setFillColor(240, 244, 255)
        doc.roundedRect(x, y, box2Width, boxHeight, 3, 3, "F")
        doc.setDrawColor(210, 218, 240)
        doc.setLineWidth(0.3)
        doc.roundedRect(x, y, box2Width, boxHeight, 3, 3, "S")
        doc.setFont("helvetica", "normal")
        doc.setFontSize(7.5)
        doc.setTextColor(...muted)
        doc.text(item.label, x + box2Width / 2, y + 8, { align: "center" })
        doc.setFont("helvetica", "bold")
        doc.setFontSize(12)
        doc.setTextColor(...dark)
        doc.text(item.value, x + box2Width / 2, y + 17, { align: "center" })
    })

    y += boxHeight + 12

    // ──────────  TRANSACTION TABLE  ──────────
    doc.setFont("helvetica", "bold")
    doc.setFontSize(11)
    doc.setTextColor(...primary)
    doc.text("Detail Transaksi", margin, y)
    y += 6

    const tableBody = data.transactions.map((tx, idx) => [
        String(idx + 1),
        tx.date,
        tx.transactionId.slice(0, 8).toUpperCase(),
        tx.cashier,
        tx.paymentMethod,
        formatIDR(tx.total),
    ])

    // Add totals row
    tableBody.push([
        "",
        "",
        "",
        "",
        "TOTAL",
        formatIDR(data.summary.totalRevenue),
    ])

    autoTable(doc, {
        startY: y,
        head: [["No", "Tanggal", "ID Transaksi", "Kasir", "Metode Bayar", "Total"]],
        body: tableBody,
        theme: "grid",
        headStyles: {
            fillColor: primary,
            textColor: [255, 255, 255],
            fontStyle: "bold",
            fontSize: 8.5,
            halign: "center",
            cellPadding: 3,
        },
        bodyStyles: {
            fontSize: 8,
            textColor: dark,
            cellPadding: 2.5,
        },
        alternateRowStyles: {
            fillColor: [245, 248, 255],
        },
        columnStyles: {
            0: { halign: "center", cellWidth: 10 },
            1: { cellWidth: 30 },
            2: { halign: "center", cellWidth: 24 },
            3: { cellWidth: 36 },
            4: { halign: "center", cellWidth: 24 },
            5: { halign: "right", cellWidth: 30 },
        },
        margin: { left: margin, right: margin },
        didParseCell: (hookData) => {
            // Style the totals row (last row)
            if (hookData.section === "body" && hookData.row.index === tableBody.length - 1) {
                hookData.cell.styles.fillColor = [22, 163, 74]
                hookData.cell.styles.textColor = [255, 255, 255]
                hookData.cell.styles.fontStyle = "bold"
                hookData.cell.styles.fontSize = 9
            }
        },
    })

    // ──────────  FOOTER  ──────────
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const finalY = (doc as any).lastAutoTable?.finalY ?? y + 50
    const footerY = Math.min(finalY + 12, doc.internal.pageSize.getHeight() - 15)

    doc.setFont("helvetica", "italic")
    doc.setFontSize(7.5)
    doc.setTextColor(...muted)
    doc.text(
        `Dicetak pada: ${new Date().toLocaleString("id-ID")}`,
        pageWidth - margin,
        footerY,
        { align: "right" }
    )
    doc.text(
        "Dokumen ini digenerate otomatis oleh sistem POS.",
        pageWidth - margin,
        footerY + 4,
        { align: "right" }
    )

    // ──────────  RETURN  ──────────
    const arrayBuffer = doc.output("arraybuffer")
    return Buffer.from(arrayBuffer)
}
