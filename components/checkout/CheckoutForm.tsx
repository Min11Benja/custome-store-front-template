'use client'

import { useState, useEffect } from 'react'
import { loadStripe } from '@stripe/stripe-js'
import {
    Elements,
    PaymentElement,
    LinkAuthenticationElement,
    useStripe,
    useElements,
} from '@stripe/react-stripe-js'
import { Loader2 } from 'lucide-react'
import { PRODUCT_CONFIG } from '@/config/product'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card'

// Make sure to call loadStripe outside of a component’s render to avoid
// recreating the Stripe object on every render.
const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!)

function CheckoutFormContent({ clientSecret, totalAmount, shippingCost }: { clientSecret: string, totalAmount: number, shippingCost: number }) {
    const stripe = useStripe()
    const elements = useElements()
    const [message, setMessage] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState(false)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!stripe || !elements) {
            return
        }

        setIsLoading(true)

        const { error } = await stripe.confirmPayment({
            elements,
            confirmParams: {
                // Make sure to change this to your payment completion page
                return_url: `${window.location.origin}/success`,
            },
            redirect: 'if_required'
        })

        if (error) {
            if (error.type === 'card_error' || error.type === 'validation_error') {
                setMessage(error.message ?? 'An unexpected error occurred.')
            } else {
                setMessage('An unexpected error occurred.')
            }
        } else {
            // Successful payment logic (redirect or show success)
            // For simplicity, we can redirect manually or just show success
            window.location.href = '/success?payment_intent_client_secret=' + clientSecret
        }

        setIsLoading(false)
    }

    return (
        <form id="payment-form" onSubmit={handleSubmit} className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Payment Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="mb-4">
                        <LinkAuthenticationElement id="link-authentication-element" />
                    </div>
                    <PaymentElement id="payment-element" options={{ layout: 'tabs' }} />

                    <div className="mt-4 space-y-2">
                        <div className="flex justify-between text-sm">
                            <span>Shipping</span>
                            <span>{new Intl.NumberFormat('en-US', { style: 'currency', currency: PRODUCT_CONFIG.currency }).format(shippingCost / 100)}</span>
                        </div>
                        <div className="flex justify-between font-bold text-lg pt-2 border-t">
                            <span>Total</span>
                            <span>{new Intl.NumberFormat('en-US', { style: 'currency', currency: PRODUCT_CONFIG.currency }).format(totalAmount / 100)}</span>
                        </div>
                    </div>
                </CardContent>
                <CardFooter>
                    <Button
                        disabled={isLoading || !stripe || !elements}
                        className="w-full"
                        type="submit"
                    >
                        {isLoading ? <Loader2 className="animate-spin h-4 w-4 mr-2" /> : "Pay now"}
                    </Button>
                </CardFooter>
            </Card>
            {message && <div className="text-red-500 text-sm text-center bg-red-50 p-3 rounded-md border border-red-200">{message}</div>}
        </form>
    )
}

export function CheckoutForm() {
    const [clientSecret, setClientSecret] = useState('')
    const [shippingCost, setShippingCost] = useState(0)
    const [totalAmount, setTotalAmount] = useState(0)

    const [address, setAddress] = useState({
        line1: '',
        city: '',
        state: '',
        postal_code: '',
        country: 'US',
    })
    const [isCalculating, setIsCalculating] = useState(false)

    // Debounce shipping calculation roughly or just calculate on zip change
    // Simple implementation: Calculate when zip is >= 5 chars
    useEffect(() => {
        const calculateShipping = async () => {
            // Basic validation: ensure we have at least zip
            if (address.postal_code.length >= 5) {
                setIsCalculating(true)
                try {
                    const res = await fetch('/api/checkout', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            address,
                            quantity: 1 // Hardcoded for single product flow for now
                        }),
                    })

                    if (!res.ok) throw new Error('Failed to fetch')

                    const data = await res.json()
                    if (data.clientSecret) {
                        setClientSecret(data.clientSecret)
                        setShippingCost(data.shippingCost)
                        setTotalAmount(data.totalAmount)
                    }
                } catch (error) {
                    console.error("Failed to calculate/initiate checkout", error)
                } finally {
                    setIsCalculating(false)
                }
            }
        }

        const timer = setTimeout(() => {
            calculateShipping()
        }, 1000)

        return () => clearTimeout(timer)
    }, [address])

    const handleAddressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setAddress({ ...address, [e.target.name]: e.target.value })
    }

    return (
        <div className="max-w-xl mx-auto space-y-8">
            <Card>
                <CardHeader>
                    <CardTitle>Shipping Address</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="line1">Address Line 1</Label>
                        <Input
                            id="line1"
                            name="line1"
                            placeholder="123 Main St"
                            value={address.line1}
                            onChange={handleAddressChange}
                            required
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="city">City</Label>
                            <Input
                                id="city"
                                name="city"
                                placeholder="New York"
                                value={address.city}
                                onChange={handleAddressChange}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="state">State</Label>
                            <Input
                                id="state"
                                name="state"
                                placeholder="NY"
                                value={address.state}
                                onChange={handleAddressChange}
                                required
                            />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="postal_code">ZIP / Postal Code</Label>
                            <Input
                                id="postal_code"
                                name="postal_code"
                                placeholder="10001"
                                value={address.postal_code}
                                onChange={handleAddressChange}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="country">Country</Label>
                            <Input
                                id="country"
                                name="country"
                                placeholder="US"
                                value={address.country}
                                onChange={handleAddressChange}
                                required
                            />
                        </div>
                    </div>
                </CardContent>
            </Card>

            {clientSecret ? (
                <Elements options={{ clientSecret, appearance: { theme: 'stripe' } }} stripe={stripePromise}>
                    <CheckoutFormContent clientSecret={clientSecret} totalAmount={totalAmount} shippingCost={shippingCost} />
                </Elements>
            ) : (
                <div className="flex flex-col items-center justify-center p-8 bg-gray-50 rounded-lg border border-dashed border-gray-300">
                    {isCalculating ? (
                        <>
                            <Loader2 className="animate-spin h-8 w-8 text-primary mb-2" />
                            <p className="text-muted-foreground">Calculating shipping...</p>
                        </>
                    ) : (
                        <p className="text-muted-foreground">Enter a valid address to continue.</p>
                    )}
                </div>
            )}
        </div>
    )
}
