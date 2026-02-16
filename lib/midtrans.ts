// Midtrans payment gateway configuration

const MIDTRANS_SERVER_KEY = process.env.MIDTRANS_SERVER_KEY ?? ""
const MIDTRANS_IS_PRODUCTION = process.env.MIDTRANS_IS_PRODUCTION === "true"

const BASE_URL = MIDTRANS_IS_PRODUCTION
    ? "https://api.midtrans.com"
    : "https://api.sandbox.midtrans.com"

const AUTH_HEADER = `Basic ${Buffer.from(MIDTRANS_SERVER_KEY + ":").toString("base64")}`

export interface MidtransQRISResponse {
    status_code: string
    status_message: string
    transaction_id: string
    order_id: string
    gross_amount: string
    payment_type: string
    transaction_status: string
    actions?: Array<{
        name: string
        method: string
        url: string
    }>
}

export interface MidtransStatusResponse {
    status_code: string
    transaction_status: string
    order_id: string
    gross_amount: string
    payment_type: string
    fraud_status?: string
    signature_key?: string
}

/**
 * Create a QRIS charge via Midtrans Core API
 */
export async function createQRISCharge(orderId: string, amount: number): Promise<MidtransQRISResponse> {
    const response = await fetch(`${BASE_URL}/v2/charge`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            Authorization: AUTH_HEADER,
        },
        body: JSON.stringify({
            payment_type: "qris",
            transaction_details: {
                order_id: orderId,
                gross_amount: amount,
            },
        }),
    })

    if (!response.ok) {
        throw new Error(`Midtrans API error: ${response.status}`)
    }

    return response.json()
}

/**
 * Check transaction status
 */
export async function checkTransactionStatus(orderId: string): Promise<MidtransStatusResponse> {
    const response = await fetch(`${BASE_URL}/v2/${orderId}/status`, {
        method: "GET",
        headers: {
            Accept: "application/json",
            Authorization: AUTH_HEADER,
        },
    })

    if (!response.ok) {
        throw new Error(`Midtrans status check error: ${response.status}`)
    }

    return response.json()
}

/**
 * Verify webhook notification signature using Web Crypto API
 */
export async function verifySignature(
    orderId: string,
    statusCode: string,
    grossAmount: string,
    signatureKey: string
): Promise<boolean> {
    // SHA-512(order_id + status_code + gross_amount + server_key)
    const payload = orderId + statusCode + grossAmount + MIDTRANS_SERVER_KEY
    const encoder = new TextEncoder()
    const data = encoder.encode(payload)
    const hashBuffer = await crypto.subtle.digest("SHA-512", data)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    const hash = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("")
    return hash === signatureKey
}
