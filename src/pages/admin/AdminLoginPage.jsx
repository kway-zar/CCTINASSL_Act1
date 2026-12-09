import { useState } from 'react'

function AdminLoginPage() {
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)
    const formData = new FormData(event.currentTarget)

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: formData.get('email'), password: formData.get('password') }),
      })
      const result = await response.json().catch(() => null)
      if (!response.ok) throw new Error(result?.message || 'Unable to sign in.')
      window.location.assign('/admin')
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : 'Unable to sign in.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="grid min-h-screen bg-[#f7f3ed] text-[#2e251d] lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden min-h-screen overflow-hidden bg-[#2b1d14] text-[#fffaf4] lg:flex lg:flex-col lg:justify-between lg:p-14">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1442512595331-e89e73853f31?auto=format&fit=crop&w=1500&q=85')] bg-cover bg-center opacity-45" />
        <div className="absolute inset-0 bg-linear-to-t from-[#21150e] via-[#21150e]/55 to-[#21150e]/20" />
        <p className="relative text-sm font-bold tracking-[0.18em]">KOPI_KO <span className="font-normal text-[#d3b99f]">/ OPERATIONS</span></p>
        <div className="relative max-w-xl pb-8">
          <p className="mb-4 text-xs font-bold tracking-[0.22em] text-[#d9ae78]">THE DAILY POUR</p>
          <h1 className="text-5xl font-semibold leading-[1.08]">Good coffee.<br />Well run.</h1>
          <p className="mt-5 max-w-md text-sm leading-6 text-[#e4d8cb]">A clear view of orders, products, and the people behind every cup.</p>
        </div>
        <p className="relative text-xs text-[#d3b99f]">Kopi_Ko administration</p>
      </section>

      <section className="flex min-h-screen items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-md">
          <a href="/" className="text-xs font-bold tracking-[0.16em] text-[#8b5a36] lg:hidden">KOPI_KO</a>
          <p className="mt-8 text-xs font-bold tracking-[0.18em] text-[#9b6840]">ADMIN ACCESS</p>
          <h2 className="mt-2 text-3xl font-semibold">Welcome back</h2>
          <p className="mt-2 text-sm text-[#786c61]">Sign in to manage your Kopi_Ko store.</p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label htmlFor="admin-email" className="mb-2 block text-sm font-semibold">Email address</label>
              <input id="admin-email" name="email" type="email" autoComplete="username" required className="min-h-12 w-full rounded-md border border-[#d9cec1] bg-white px-4 text-sm outline-none transition focus:border-[#8b5a36] focus:ring-2 focus:ring-[#8b5a36]/15" placeholder="admin@kopi-ko.com" />
            </div>
            <div>
              <label htmlFor="admin-password" className="mb-2 block text-sm font-semibold">Password</label>
              <input id="admin-password" name="password" type="password" autoComplete="current-password" required className="min-h-12 w-full rounded-md border border-[#d9cec1] bg-white px-4 text-sm outline-none transition focus:border-[#8b5a36] focus:ring-2 focus:ring-[#8b5a36]/15" placeholder="Enter your password" />
            </div>
            {error && <p role="alert" className="rounded-md border border-[#dfb8ad] bg-[#fff1ed] px-3 py-2.5 text-sm text-[#8e3828]">{error}</p>}
            <button type="submit" disabled={isSubmitting} className="min-h-12 w-full rounded-md bg-[#392619] px-4 text-sm font-semibold text-white transition hover:bg-[#563a25] disabled:cursor-wait disabled:opacity-60">
              {isSubmitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
          <a href="/" className="mt-7 inline-block text-sm font-medium text-[#76695e] transition hover:text-[#392619]">← Back to the storefront</a>
        </div>
      </section>
    </main>
  )
}

export default AdminLoginPage