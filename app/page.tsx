import { CheckoutForm } from '@/components/checkout/CheckoutForm'
import { PRODUCT_CONFIG } from '@/config/product'
import { ShoppingBag, ShieldCheck, Zap } from 'lucide-react'

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <section className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-4 py-16 md:py-24 grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center px-3 py-1 rounded-full bg-blue-50 text-blue-600 text-sm font-medium">
              <Zap className="w-4 h-4 mr-1" /> New Release 2026
            </div>
            <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-gray-900">
              {PRODUCT_CONFIG.name}
            </h1>
            <p className="text-lg text-gray-600 max-w-lg">
              {PRODUCT_CONFIG.description}
            </p>
            <div className="flex items-center space-x-4">
              <span className="text-3xl font-bold text-gray-900">
                {new Intl.NumberFormat('en-US', { style: 'currency', currency: PRODUCT_CONFIG.currency }).format(PRODUCT_CONFIG.price / 100)}
              </span>
              <span className="text-sm text-gray-500">+ Dynamic Shipping</span>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-500">
              <ShieldCheck className="w-4 h-4 text-green-500" />
              <span>Secure checkout powered by Stripe</span>
            </div>
          </div>
          <div className="relative aspect-square md:aspect-[4/3] bg-gray-100 rounded-2xl overflow-hidden shadow-xl">
            {/* Replace with actual image */}
            <div className="absolute inset-0 flex items-center justify-center text-gray-400">
              <ShoppingBag className="w-24 h-24 opacity-20" />
              <span className="sr-only">Product Image</span>
            </div>
          </div>
        </div>
      </section>

      {/* Checkout Section */}
      <section className="max-w-6xl mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900">Details & Checkout</h2>
            <p className="mt-2 text-gray-600">Enter your shipping details to calculate costs.</p>
          </div>
          <CheckoutForm />
        </div>
      </section>

      <footer className="bg-white border-t mt-auto py-12">
        <div className="max-w-6xl mx-auto px-4 text-center text-gray-500 text-sm">
          &copy; {new Date().getFullYear()} {PRODUCT_CONFIG.name}. All rights reserved.
        </div>
      </footer>
    </div>
  )
}
