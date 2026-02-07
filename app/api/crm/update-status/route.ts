import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { resend } from '@/lib/resend'
import { z } from 'zod'

const statusUpdateSchema = z.object({
    secretKey: z.string(),
    orderId: z.string(),
    status: z.enum(['paid', 'boxed', 'shipped', 'delivered']),
    trackingNumber: z.string().optional(),
})

export async function POST(req: Request) {
    try {
        const body = await req.json()
        const { secretKey, orderId, status, trackingNumber } = statusUpdateSchema.parse(body)

        // Security check
        if (secretKey !== process.env.CRM_SECRET_KEY) {
            return new NextResponse('Unauthorized', { status: 401 })
        }

        const supabase = createAdminClient()

        // Update Supabase
        const { data: order, error } = await supabase
            .from('orders')
            .update({ status, tracking_number: trackingNumber })
            .eq('stripe_payment_id', orderId) // Assuming orderId passed is Stripe ID, or could be UUID
            .select('customer_email')
            .single()

        if (error || !order) {
            console.error("Order not found or update failed", error)
            return new NextResponse('Order not found', { status: 404 })
        }

        // Send Email Notification
        if (status === 'shipped' && trackingNumber) {
            await resend.emails.send({
                from: process.env.RESEND_FROM_EMAIL!,
                to: order.customer_email,
                subject: 'Your Order has Shipped!',
                html: `<h1>Good news!</h1><p>Your order ${orderId} has been shipped.</p><p>Tracking Number: ${trackingNumber}</p>`
            })
        } else if (status === 'delivered') {
            await resend.emails.send({
                from: process.env.RESEND_FROM_EMAIL!,
                to: order.customer_email,
                subject: 'Your Order has Arrived!',
                html: `<h1>Success!</h1><p>Your order ${orderId} has been delivered.</p>`
            })
        }

        return new NextResponse('Updated', { status: 200 })

    } catch (error) {
        console.error('CRM Update Error:', error)
        return new NextResponse('Bad Request', { status: 400 })
    }
}
