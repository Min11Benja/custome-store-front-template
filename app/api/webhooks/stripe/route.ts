import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import { createAdminClient } from '@/lib/supabase/admin'
import { resend } from '@/lib/resend'
import { appendToSheet } from '@/lib/google-sheets'

export async function POST(req: Request) {
    const body = await req.text()
    const signature = (await headers()).get('Stripe-Signature') as string

    let event

    try {
        event = stripe.webhooks.constructEvent(
            body,
            signature,
            process.env.STRIPE_WEBHOOK_SECRET!
        )
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Unknown error'
        return new NextResponse(`Webhook Error: ${message}`, { status: 400 })
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const session = event.data.object as any

    if (event.type === 'payment_intent.succeeded') {
        const supabase = createAdminClient()

        // Retrieve metadata
        const { customer_address, shipping_cost, product_price } = session.metadata
        const address = JSON.parse(customer_address)
        const email = session.receipt_email || 'unknown@example.com'

        // 1. Insert into Supabase
        const { error: dbError } = await supabase
            .from('orders')
            .insert({
                stripe_payment_id: session.id,
                customer_email: email,
                customer_name: session.shipping?.name || 'Unknown',
                customer_address: address,
                shipping_cost: parseFloat(shipping_cost),
                product_price: parseFloat(product_price),
                total_amount: session.amount,
                status: 'paid'
            })

        if (dbError) {
            console.error('Supabase Error:', dbError)
            return new NextResponse('Database Error', { status: 500 })
        }

        // 2. Append to Google Sheet
        try {
            const customerName = session.shipping?.name || 'Unknown'
            const fullAddress = `${address.line1}, ${address.city}, ${address.state}, ${address.postal_code}, ${address.country}`

            await appendToSheet([
                new Date().toISOString(),
                customerName,
                email,
                fullAddress,
                'PAID',
                session.id,
                (session.amount / 100).toString()
            ])
        } catch (sheetError) {
            console.error('Sheet Error:', sheetError)
        }

        // 3. Send Email
        try {
            await resend.emails.send({
                from: process.env.RESEND_FROM_EMAIL!,
                to: email,
                subject: 'Order Confirmed',
                html: `<h1>Thank you for your order!</h1><p>Order ID: ${session.id}</p><p>We will notify you when it ships.</p>`
            })
        } catch (emailError) {
            console.error('Resend Error:', emailError)
        }
    }

    return new NextResponse(null, { status: 200 })
}
