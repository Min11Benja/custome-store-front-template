import { NextResponse } from 'next/server'
import { z } from 'zod'

const shippingSchema = z.object({
    address: z.object({
        line1: z.string().min(1),
        city: z.string().min(1),
        state: z.string().min(1),
        postal_code: z.string().min(1),
        country: z.string().min(1),
    }),
})

export async function POST(req: Request) {
    try {
        const body = await req.json()
        const { address } = shippingSchema.parse(body)

        // Mock Logic: Return a random price between $10 and $50 based on zip length
        // In a real app, this would call a shipping provider API
        const baseRate = 1000 // $10.00
        const variableRate = (address.postal_code.length % 5) * 500 // Random-ish
        const shippingCost = baseRate + variableRate

        return NextResponse.json({
            amount: shippingCost,
            currency: 'usd',
            formatted: new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: 'USD',
            }).format(shippingCost / 100),
        })
    } catch (error) {
        console.error('Shipping calculation error:', error)
        return NextResponse.json(
            { error: 'Invalid address or calculation failed' },
            { status: 400 }
        )
    }
}
