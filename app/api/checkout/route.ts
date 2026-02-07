import { NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import { z } from 'zod'
import { PRODUCT_CONFIG } from '@/config/product'

const checkoutSchema = z.object({
    address: z.object({
        line1: z.string(),
        city: z.string(),
        state: z.string(),
        postal_code: z.string(),
        country: z.string(),
    }),
    quantity: z.number().min(1),
})

const calculateShipping = (postal_code: string) => {
    const baseRate = 1000 // $10.00
    const variableRate = (postal_code.length % 5) * 500
    return baseRate + variableRate
}

export async function POST(req: Request) {
    try {
        const body = await req.json()
        const { address, quantity } = checkoutSchema.parse(body)

        const shippingCost = calculateShipping(address.postal_code)
        const totalAmount = (PRODUCT_CONFIG.price * quantity) + shippingCost

        const paymentIntent = await stripe.paymentIntents.create({
            amount: totalAmount,
            currency: PRODUCT_CONFIG.currency,
            automatic_payment_methods: {
                enabled: true,
            },
            metadata: {
                customer_address: JSON.stringify(address),
                product_quantity: quantity,
                shipping_cost: shippingCost,
                product_price: PRODUCT_CONFIG.price,
                product_name: PRODUCT_CONFIG.name
            },
        })

        return NextResponse.json({
            clientSecret: paymentIntent.client_secret,
            totalAmount: totalAmount,
            shippingCost: shippingCost
        })
    } catch (error) {
        console.error('Checkout error:', error)
        return NextResponse.json(
            { error: 'Error creating payment intent' },
            { status: 500 }
        )
    }
}
