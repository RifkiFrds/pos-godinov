import ExcelJS from "exceljs"

export interface ExcelReportData {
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
        items: string
        total: number
    }>
}

export async function generateExcel(data: ExcelReportData): Promise<Buffer> {
    const wb = new ExcelJS.Workbook()
    wb.creator = data.storeName
    wb.created = new Date()

    const ws = wb.addWorksheet("Laporan POS", {
        properties: { defaultColWidth: 18 },
    })

    // ──────────  COLORS  ──────────
    const primaryColor = "1E3A8A"
    const accentGreen = "16A34A"
    const lightBg = "F0F4FF"
    const white = "FFFFFF"

    // ──────────  COLUMN SETUP  ──────────
    ws.columns = [
        { key: "col1", width: 8 },   // No
        { key: "col2", width: 22 },  // Date
        { key: "col3", width: 18 },  // Transaction ID
        { key: "col4", width: 22 },  // Cashier
        { key: "col5", width: 14 },  // Payment
        { key: "col6", width: 30 },  // Items
        { key: "col7", width: 20 },  // Total
    ]

    // ──────────  TITLE SECTION  ──────────
    const titleRow = ws.addRow(["LAPORAN TRANSAKSI POS"])
    ws.mergeCells("A1:G1")
    titleRow.getCell(1).font = { size: 18, bold: true, color: { argb: primaryColor } }
    titleRow.getCell(1).alignment = { horizontal: "center", vertical: "middle" }
    titleRow.height = 36

    const storeRow = ws.addRow([data.storeName])
    ws.mergeCells("A2:G2")
    storeRow.getCell(1).font = { size: 12, bold: true, color: { argb: "333333" } }
    storeRow.getCell(1).alignment = { horizontal: "center" }

    const addrRow = ws.addRow([`${data.storeAddress} | ${data.storePhone}`])
    ws.mergeCells("A3:G3")
    addrRow.getCell(1).font = { size: 10, color: { argb: "666666" } }
    addrRow.getCell(1).alignment = { horizontal: "center" }

    ws.addRow([]) // spacing

    const periodRow = ws.addRow([`Periode: ${data.startDate} — ${data.endDate}`])
    ws.mergeCells("A5:G5")
    periodRow.getCell(1).font = { size: 10, bold: true, color: { argb: "555555" } }
    periodRow.getCell(1).alignment = { horizontal: "center" }

    ws.addRow([]) // spacing

    // ──────────  SUMMARY SECTION  ──────────
    const summaryTitleRow = ws.addRow(["RINGKASAN"])
    ws.mergeCells("A7:G7")
    summaryTitleRow.getCell(1).font = { size: 12, bold: true, color: { argb: primaryColor } }
    summaryTitleRow.getCell(1).border = { bottom: { style: "medium", color: { argb: primaryColor } } }

    ws.addRow([]) // spacing

    const summaryLabels = [
        ["Total Transaksi", data.summary.totalTransactions],
        ["Total Pendapatan", data.summary.totalRevenue],
        ["Total Tunai", data.summary.totalCash],
        ["Total QRIS", data.summary.totalQRIS],
        ["Total Item Terjual", data.summary.totalItemsSold],
    ]

    for (const [label, value] of summaryLabels) {
        const r = ws.addRow([label, "", value])
        ws.mergeCells(r.number, 1, r.number, 2)
        r.getCell(1).font = { size: 10, color: { argb: "444444" } }
        r.getCell(3).font = { size: 10, bold: true, color: { argb: "222222" } }
        if (typeof value === "number" && label !== "Total Transaksi" && label !== "Total Item Terjual") {
            r.getCell(3).numFmt = '"Rp "#,##0'
        }
        r.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: lightBg } }
        r.getCell(2).fill = { type: "pattern", pattern: "solid", fgColor: { argb: lightBg } }
        r.getCell(3).fill = { type: "pattern", pattern: "solid", fgColor: { argb: lightBg } }
    }

    ws.addRow([]) // spacing
    ws.addRow([]) // spacing

    // ──────────  TABLE HEADER  ──────────
    const headerLabels = ["No", "Tanggal", "ID Transaksi", "Kasir", "Metode Bayar", "Produk", "Total"]
    const headerRow = ws.addRow(headerLabels)

    headerRow.eachCell((cell) => {
        cell.font = { size: 10, bold: true, color: { argb: white } }
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: primaryColor } }
        cell.alignment = { horizontal: "center", vertical: "middle" }
        cell.border = {
            top: { style: "thin", color: { argb: primaryColor } },
            bottom: { style: "thin", color: { argb: primaryColor } },
            left: { style: "thin", color: { argb: "D0D5E0" } },
            right: { style: "thin", color: { argb: "D0D5E0" } },
        }
    })
    headerRow.height = 28

    // ──────────  TABLE BODY  ──────────
    data.transactions.forEach((tx, idx) => {
        const row = ws.addRow([
            idx + 1,
            tx.date,
            tx.transactionId.slice(0, 8).toUpperCase(),
            tx.cashier,
            tx.paymentMethod,
            tx.items,
            tx.total,
        ])

        const isAlt = idx % 2 === 1
        const bgColor = isAlt ? lightBg : white

        row.eachCell((cell, colNumber) => {
            cell.font = { size: 10, color: { argb: "333333" } }
            cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bgColor } }
            cell.border = {
                bottom: { style: "thin", color: { argb: "E2E8F0" } },
                left: { style: "thin", color: { argb: "E2E8F0" } },
                right: { style: "thin", color: { argb: "E2E8F0" } },
            }
            if (colNumber === 7) {
                cell.numFmt = '"Rp "#,##0'
                cell.alignment = { horizontal: "right" }
            }
            if (colNumber === 1) {
                cell.alignment = { horizontal: "center" }
            }
        })
    })

    // ──────────  TOTALS ROW  ──────────
    const totalRowNum = ws.lastRow!.number + 1
    const totalsRow = ws.addRow([
        "",
        "",
        "",
        "",
        "",
        "TOTAL",
        data.summary.totalRevenue,
    ])

    totalsRow.eachCell((cell, colNumber) => {
        cell.font = { size: 11, bold: true, color: { argb: white } }
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: accentGreen } }
        cell.border = {
            top: { style: "medium", color: { argb: accentGreen } },
            bottom: { style: "medium", color: { argb: accentGreen } },
        }
        if (colNumber === 7) {
            cell.numFmt = '"Rp "#,##0'
            cell.alignment = { horizontal: "right" }
        }
        if (colNumber === 6) {
            cell.alignment = { horizontal: "right" }
        }
    })

    // ──────────  FOOTER  ──────────
    ws.addRow([])
    const footerRow = ws.addRow([`Dicetak pada: ${new Date().toLocaleString("id-ID")}`])
    ws.mergeCells(`A${footerRow.number}:G${footerRow.number}`)
    footerRow.getCell(1).font = { size: 9, italic: true, color: { argb: "999999" } }
    footerRow.getCell(1).alignment = { horizontal: "right" }

    // ──────────  GENERATE  ──────────
    const arrayBuffer = await wb.xlsx.writeBuffer()
    return Buffer.from(arrayBuffer)
}
