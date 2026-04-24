import { createClient } from '@/lib/supabase/server'
import Stripe from 'stripe'

export const dynamic = 'force-dynamic'

interface ServiceStatus {
  name: string
  status: 'connected' | 'error'
  message: string
}

async function checkServices(): Promise<ServiceStatus[]> {
  const results: ServiceStatus[] = []

  // Check Supabase
  try {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.getSession()
    results.push({
      name: 'Supabase',
      status: error ? 'error' : 'connected',
      message: error ? error.message : 'Auth connection verified',
    })
  } catch (error) {
    results.push({
      name: 'Supabase',
      status: 'error',
      message: error instanceof Error ? error.message : 'Failed to connect',
    })
  }

  // Check OpenAI
  try {
    const response = await fetch('https://api.openai.com/v1/models', {
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
    })
    results.push({
      name: 'OpenAI',
      status: response.ok ? 'connected' : 'error',
      message: response.ok ? 'API connection verified' : `HTTP ${response.status}`,
    })
  } catch (error) {
    results.push({
      name: 'OpenAI',
      status: 'error',
      message: error instanceof Error ? error.message : 'Failed to connect',
    })
  }

  // Check Stripe
  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)
    await stripe.balance.retrieve()
    results.push({
      name: 'Stripe',
      status: 'connected',
      message: 'API connection verified',
    })
  } catch (error) {
    results.push({
      name: 'Stripe',
      status: 'error',
      message: error instanceof Error ? error.message : 'Failed to connect',
    })
  }

  // Check PostHog
  const hasPostHog =
    !!process.env.NEXT_PUBLIC_POSTHOG_KEY &&
    !!process.env.NEXT_PUBLIC_POSTHOG_HOST
  results.push({
    name: 'PostHog',
    status: hasPostHog ? 'connected' : 'error',
    message: hasPostHog
      ? 'Environment variables configured'
      : 'Missing environment variables',
  })

  return results
}

export default async function Home() {
  const services = await checkServices()
  const allConnected = services.every((s) => s.status === 'connected')

  return (
    <div className="flex min-h-screen items-center justify-center p-8">
      <div className="w-full max-w-2xl space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold">AI SaaS MVP</h1>
          <p className="mt-2 text-gray-600">Service Connection Status</p>
        </div>

        <div className="space-y-4">
          {services.map((service) => (
            <div
              key={service.name}
              className="flex items-center justify-between rounded-lg border p-4"
            >
              <div className="flex items-center gap-3">
                <div
                  className={`h-3 w-3 rounded-full ${
                    service.status === 'connected'
                      ? 'bg-green-500'
                      : 'bg-red-500'
                  }`}
                />
                <div>
                  <h3 className="font-semibold">{service.name}</h3>
                  <p className="text-sm text-gray-600">{service.message}</p>
                </div>
              </div>
              <span
                className={`text-sm font-medium ${
                  service.status === 'connected'
                    ? 'text-green-600'
                    : 'text-red-600'
                }`}
              >
                {service.status === 'connected' ? 'Connected' : 'Error'}
              </span>
            </div>
          ))}
        </div>

        {allConnected && (
          <div className="rounded-lg bg-green-50 p-4 text-center">
            <p className="font-medium text-green-800">
              ✓ All services connected successfully!
            </p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 pt-4">
          <a
            href="/auth/signup"
            className="rounded bg-black px-4 py-2 text-center text-white hover:bg-gray-800"
          >
            Sign Up
          </a>
          <a
            href="/auth/login"
            className="rounded border border-black px-4 py-2 text-center hover:bg-gray-50"
          >
            Log In
          </a>
        </div>
      </div>
    </div>
  )
}
