import { useEffect, useMemo, useState } from 'react'

const sections = [
  { id: 'overview', label: 'Overview', icon: '◫' },
  { id: 'orders', label: 'Orders', icon: '▤' },
  { id: 'products', label: 'Products', icon: '◈' },
  { id: 'blogs', label: 'Journal', icon: '▧' },
  { id: 'team', label: 'Team', icon: '♧' },
]
const resourceConfig = {
  products: {
    title: 'Products', endpoint: '/api/products', singular: 'product',
    fields: [
      { name: 'name', label: 'Product name', required: true },
      { name: 'slug', label: 'URL slug', required: true },
      { name: 'category', label: 'Category', type: 'select', options: ['Coffee', 'Refreshers', 'Non-Coffee', 'Pastries'], required: true },
      { name: 'image', label: 'Image URL', type: 'url' },
      { name: 'sizesText', label: 'Sizes and prices', placeholder: 'Small:145, Large:175', required: true },
    ],
    columns: ['name', 'category', 'sizes'],
  },
  blogs: {
    title: 'Journal', endpoint: '/api/blogs', singular: 'article',
    fields: [
      { name: 'title', label: 'Title', required: true },
      { name: 'id', label: 'Article ID', required: true },
      { name: 'category', label: 'Category', required: true },
      { name: 'excerpt', label: 'Excerpt', type: 'textarea', required: true },
      { name: 'image', label: 'Image URL', type: 'url' },
      { name: 'author', label: 'Author', required: true },
      { name: 'date', label: 'Display date', required: true },
      { name: 'readTime', label: 'Read time', required: true },
    ],
    columns: ['title', 'category', 'author'],
  },
  team: {
    title: 'Team', endpoint: '/api/team', singular: 'team member',
    fields: [
      { name: 'name', label: 'Name', required: true },
      { name: 'role', label: 'Role', required: true },
      { name: 'detail', label: 'Bio', type: 'textarea' },
      { name: 'image', label: 'Image URL', type: 'url' },
    ],
    columns: ['name', 'role', 'detail'],
  },
}
const orderStatuses = ['pending', 'confirmed', 'completed', 'cancelled']
const peso = (value) => `₱${Number(value || 0).toLocaleString('en-PH')}`
const dateLabel = (value) => new Date(value).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })

function formatResource(item, key) {
  if (key === 'products') return { ...item, sizesText: item.sizes.map((size) => `${size.label}:${size.price}`).join(', ') }
  return item
}

function resourcePayload(formData, key) {
  const payload = Object.fromEntries(formData.entries())
  if (key === 'products') {
    const sizes = payload.sizesText.split(',').map((entry) => {
      const separator = entry.lastIndexOf(':')
      return { label: entry.slice(0, separator).trim(), price: Number(entry.slice(separator + 1).trim()) }
    })
    if (sizes.some((size) => !size.label || !Number.isFinite(size.price) || size.price < 0)) {
      throw new Error('Enter sizes as Label:price, separated by commas.')
    }
    return { name: payload.name, slug: payload.slug, category: payload.category, image: payload.image, sizes }
  }
  return payload
}

function AdminDashboardPage() {
  const [admin, setAdmin] = useState(null)
  const [activeSection, setActiveSection] = useState('overview')
  const [data, setData] = useState({ products: [], blogs: [], team: [], orders: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [query, setQuery] = useState('')
  const [refreshError, setRefreshError] = useState('')
  const [lastRefreshedAt, setLastRefreshedAt] = useState(null)
  const [orderStatusFilter, setOrderStatusFilter] = useState('all')
  const [fulfillmentFilter, setFulfillmentFilter] = useState('all')
  const [orderStartDate, setOrderStartDate] = useState('')
  const [orderEndDate, setOrderEndDate] = useState('')

  async function apiRequest(url, options = {}) {
    const response = await fetch(url, { credentials: 'same-origin', ...options })
    const result = response.status === 204 ? null : await response.json().catch(() => null)
    if (response.status === 401) {
      window.location.assign('/admin/login')
      throw new Error('Your admin session has expired. Sign in again.')
    }
    if (!response.ok) throw new Error(result?.message || `Request failed (${response.status}).`)
    return result
  }

  useEffect(() => {
    let active = true
    let authenticated = false
    let refreshing = false

    async function loadRecords() {
      const [products, blogs, team, orders] = await Promise.all([
        apiRequest('/api/products'), apiRequest('/api/blogs'), apiRequest('/api/team'), apiRequest('/api/orders'),
      ])
      if (!active) return
      setData({ products, blogs, team, orders })
      setLastRefreshedAt(new Date())
    }

    async function loadDashboard() {
      try {
        const currentAdmin = await apiRequest('/api/auth/me')
        if (!active) return
        authenticated = true
        setAdmin(currentAdmin)
        await loadRecords()
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Unable to load dashboard data.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadDashboard()
    const intervalId = window.setInterval(async () => {
      if (!active || !authenticated || refreshing) return
      refreshing = true
      try {
        await loadRecords()
        if (active) {
          setRefreshError('')
          setError('')
        }
      } catch (refreshFailure) {
        if (active) setRefreshError(refreshFailure instanceof Error ? refreshFailure.message : 'Unable to refresh dashboard data.')
      } finally {
        refreshing = false
      }
    }, 5000)

    return () => {
      active = false
      window.clearInterval(intervalId)
    }
  }, [])

  const filteredItems = useMemo(() => {
    const items = data[activeSection] || []
    const normalizedQuery = query.trim().toLowerCase()
    return items.filter((item) => {
      if (normalizedQuery && !JSON.stringify(item).toLowerCase().includes(normalizedQuery)) return false
      if (activeSection !== 'orders') return true
      if (orderStatusFilter !== 'all' && item.status !== orderStatusFilter) return false
      if (fulfillmentFilter !== 'all' && item.fulfillment !== fulfillmentFilter) return false

      const orderDate = new Date(item.createdAt)
      if (orderStartDate && orderDate < new Date(`${orderStartDate}T00:00:00`)) return false
      if (orderEndDate && orderDate > new Date(`${orderEndDate}T23:59:59.999`)) return false
      return true
    })
  }, [activeSection, data, fulfillmentFilter, orderEndDate, orderStartDate, orderStatusFilter, query])

  async function handleLogout() {
    await apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {})
    window.location.assign('/admin/login')
  }

  async function handleSave(event) {
    event.preventDefault()
    if (!editing) return
    setSaving(true)
    setError('')
    try {
      const payload = resourcePayload(new FormData(event.currentTarget), editing.resource)
      const endpoint = resourceConfig[editing.resource].endpoint
      const isExisting = Boolean(editing.item?._id)
      const result = await apiRequest(`${endpoint}${isExisting ? `/${editing.item._id}` : ''}`, {
        method: isExisting ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      setData((current) => ({
        ...current,
        [editing.resource]: isExisting
          ? current[editing.resource].map((item) => item._id === result._id ? result : item)
          : [result, ...current[editing.resource]],
      }))
      setEditing(null)
      setNotice(`${resourceConfig[editing.resource].singular} saved.`)
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save changes.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(resource, item) {
    if (!window.confirm(`Delete this ${resourceConfig[resource].singular}? This cannot be undone.`)) return
    try {
      await apiRequest(`${resourceConfig[resource].endpoint}/${item._id}`, { method: 'DELETE' })
      setData((current) => ({ ...current, [resource]: current[resource].filter((entry) => entry._id !== item._id) }))
      setNotice(`${resourceConfig[resource].singular} deleted.`)
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Unable to delete item.')
    }
  }

  async function changeOrderStatus(order, status) {
    try {
      const updated = await apiRequest(`/api/orders/${order._id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      setData((current) => ({ ...current, orders: current.orders.map((item) => item._id === updated._id ? updated : item) }))
      setNotice(`Order #${updated._id.slice(-6)} updated.`)
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'Unable to update order.')
    }
  }

  const pendingOrders = data.orders.filter((order) => order.status === 'pending').length
  const completedSales = data.orders.filter((order) => order.status === 'completed').reduce((sum, order) => sum + order.total, 0)
  const todayOrders = data.orders.filter((order) => new Date(order.createdAt).toDateString() === new Date().toDateString()).length

  if (loading) return <main className="grid min-h-screen place-items-center bg-[#f5f3ee] text-sm text-[#756b60]">Loading Kopi_Ko operations…</main>

  return (
    <div className="min-h-screen bg-[#f5f3ee] text-[#28241f]">
      <header className="flex min-h-16 items-center justify-between border-b border-[#e5dfd6] bg-white px-4 sm:px-8">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-md bg-[#392619] text-sm font-bold text-white">K</span>
          <div><p className="text-sm font-bold tracking-wide">KOPI_KO</p><p className="text-[10px] font-semibold tracking-[0.16em] text-[#8b7f72]">ADMINISTRATION</p></div>
        </div>
        <div className="flex items-center gap-3 sm:gap-5">
          <a href="/" className="hidden text-xs font-semibold text-[#71675d] hover:text-[#392619] sm:block">View storefront ↗</a>
          <span className="hidden max-w-48 truncate text-xs text-[#766c62] md:block">{admin?.email}</span>
          <button type="button" onClick={handleLogout} className="rounded-md border border-[#ded6cc] px-3 py-2 text-xs font-semibold hover:bg-[#f7f3ed]">Sign out</button>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1440px] lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav className="flex gap-1 overflow-x-auto border-b border-[#e5dfd6] bg-[#fbfaf7] p-3 lg:min-h-[calc(100vh-64px)] lg:flex-col lg:border-b-0 lg:border-r lg:p-5" aria-label="Admin sections">
          {sections.map((section) => (
            <button key={section.id} type="button" onClick={() => { setActiveSection(section.id); setQuery(''); setError(''); setNotice('') }} aria-current={activeSection === section.id ? 'page' : undefined} className={`flex shrink-0 items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm font-medium transition ${activeSection === section.id ? 'bg-[#392619] text-white' : 'text-[#6f665d] hover:bg-[#eee8df]'}`}>
              <span className="w-5 text-center text-base" aria-hidden="true">{section.icon}</span>{section.label}
              {section.id === 'orders' && pendingOrders > 0 && <span className="ml-auto rounded-full bg-[#dd9f58] px-2 py-0.5 text-[10px] font-bold text-[#2b1d14]">{pendingOrders}</span>}
            </button>
          ))}
          <div className="mt-auto hidden border-t border-[#e5dfd6] pt-4 text-[11px] leading-5 text-[#968b7e] lg:block">Kopi_Ko store console<br />Connected to live records</div>
        </nav>

        <main className="min-w-0 px-4 py-6 sm:px-8 sm:py-9">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div><p className="text-[10px] font-bold tracking-[0.2em] text-[#a06b3d]">STORE OPERATIONS</p><h1 className="mt-1 text-2xl font-semibold">{activeSection === 'overview' ? 'Overview' : resourceConfig[activeSection]?.title || 'Orders'}</h1><p className="mt-1 text-sm text-[#81766b]">{activeSection === 'overview' ? 'A live read on what is happening at Kopi_Ko.' : `Manage ${activeSection === 'blogs' ? 'journal articles' : activeSection}.`}</p></div>
            {activeSection !== 'overview' && activeSection !== 'orders' && <button type="button" onClick={() => { setError(''); setEditing({ resource: activeSection, item: null }) }} className="rounded-md bg-[#392619] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#563a25]">＋ Add {resourceConfig[activeSection].singular}</button>}
          </div>

          {(error || refreshError) && <p role="alert" className="mb-5 rounded-md border border-[#dfb8ad] bg-[#fff1ed] px-4 py-3 text-sm text-[#8e3828]">{error || refreshError}</p>}
          {notice && <p role="status" className="mb-5 rounded-md border border-[#c9d7c2] bg-[#f0f6ed] px-4 py-3 text-sm text-[#42613b]">{notice}</p>}
          <p className="mb-4 text-[11px] text-[#81766b]">
            Refreshes every 5 seconds{lastRefreshedAt ? ` · Updated ${lastRefreshedAt.toLocaleTimeString()}` : ''}
          </p>

          {activeSection === 'overview' ? (
            <>
              <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Store statistics">
                <StatCard label="Orders today" value={todayOrders} note={`${data.orders.length} total records`} accent="orange" />
                <StatCard label="Needs attention" value={pendingOrders} note="Orders awaiting confirmation" accent="red" />
                <StatCard label="Completed sales" value={peso(completedSales)} note="From completed orders" accent="green" />
                <StatCard label="Active products" value={data.products.length} note={`${data.team.length} team members`} accent="brown" />
              </section>
              <section className="mt-7 border-y border-[#e1dbd2] bg-white" aria-labelledby="recent-orders-heading">
                <div className="flex items-center justify-between border-b border-[#eee9e2] px-4 py-4 sm:px-5"><div><h2 id="recent-orders-heading" className="text-sm font-bold">Recent orders</h2><p className="mt-1 text-xs text-[#8b8075]">Latest customer activity</p></div><button type="button" onClick={() => setActiveSection('orders')} className="text-xs font-semibold text-[#8b5a36] hover:underline">All orders →</button></div>
                <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-xs"><thead className="bg-[#fbfaf7] text-[10px] uppercase tracking-wider text-[#91867a]"><tr><th className="px-5 py-3 font-semibold">Order</th><th className="px-5 py-3 font-semibold">Customer</th><th className="px-5 py-3 font-semibold">Date</th><th className="px-5 py-3 font-semibold">Total</th><th className="px-5 py-3 font-semibold">Status</th></tr></thead><tbody>{data.orders.slice(0, 6).map((order) => <tr key={order._id} className="border-t border-[#f0ece6]"><td className="px-5 py-3 font-semibold">#{order._id.slice(-6).toUpperCase()}</td><td className="px-5 py-3">{order.customer.name}</td><td className="px-5 py-3 text-[#81766b]">{dateLabel(order.createdAt)}</td><td className="px-5 py-3 font-semibold">{peso(order.total)}</td><td className="px-5 py-3"><StatusLabel status={order.status} /></td></tr>)}{!data.orders.length && <tr><td colSpan="5" className="px-5 py-10 text-center text-sm text-[#8b8075]">No orders yet.</td></tr>}</tbody></table></div>
              </section>
              <section className="mt-7 grid gap-6 lg:grid-cols-2">
                <div className="border-y border-[#e1dbd2] bg-white p-5"><h2 className="text-sm font-bold">Catalog mix</h2><div className="mt-5 space-y-3">{['Coffee', 'Refreshers', 'Non-Coffee', 'Pastries'].map((category) => { const count = data.products.filter((product) => product.category === category).length; const width = data.products.length ? `${Math.max(4, count / data.products.length * 100)}%` : '0%'; return <div key={category}><div className="mb-1 flex justify-between text-xs"><span>{category}</span><span className="text-[#81766b]">{count}</span></div><div className="h-1.5 bg-[#eee9e2]"><div className="h-full bg-[#9b6840]" style={{ width }} /></div></div> })}</div></div>
                <div className="border-y border-[#e1dbd2] bg-white p-5"><h2 className="text-sm font-bold">Store content</h2><div className="mt-4 divide-y divide-[#eee9e2]">{[['Products', data.products.length, 'products'], ['Journal articles', data.blogs.length, 'blogs'], ['Team members', data.team.length, 'team']].map(([label, count, id]) => <button key={id} type="button" onClick={() => setActiveSection(id)} className="flex w-full items-center justify-between py-3 text-left text-sm hover:text-[#8b5a36]"><span>{label}</span><span className="font-semibold">{count} <span aria-hidden="true">→</span></span></button>)}</div></div>
              </section>
            </>
          ) : activeSection === 'orders' ? (
            <section className="border-y border-[#e1dbd2] bg-white">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eee9e2] px-4 py-4 sm:px-5"><div><h2 className="text-sm font-bold">Orders <span className="ml-1 font-normal text-[#8b8075]">{filteredItems.length} of {data.orders.length}</span></h2><p className="mt-1 text-xs text-[#8b8075]">Customer details, fulfillment, and status</p></div><SearchInput query={query} setQuery={setQuery} label="Search orders" /></div>
              <div className="flex flex-wrap items-end gap-3 border-b border-[#eee9e2] bg-[#fbfaf7] px-4 py-3 sm:px-5">
                <label className="grid gap-1 text-[10px] font-semibold text-[#81766b]">Status
                  <select value={orderStatusFilter} onChange={(event) => setOrderStatusFilter(event.target.value)} className="min-h-9 min-w-36 rounded-md border border-[#ded6cc] bg-white px-2.5 text-xs text-[#28241f] outline-none focus:border-[#8b5a36]">
                    <option value="all">All statuses</option>
                    {orderStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
                  </select>
                </label>
                <label className="grid gap-1 text-[10px] font-semibold text-[#81766b]">Fulfillment
                  <select value={fulfillmentFilter} onChange={(event) => setFulfillmentFilter(event.target.value)} className="min-h-9 min-w-36 rounded-md border border-[#ded6cc] bg-white px-2.5 text-xs text-[#28241f] outline-none focus:border-[#8b5a36]">
                    <option value="all">All types</option>
                    <option value="pickup">Pickup</option>
                    <option value="delivery">Delivery</option>
                  </select>
                </label>
                <label className="grid gap-1 text-[10px] font-semibold text-[#81766b]">From
                  <input type="date" value={orderStartDate} max={orderEndDate || undefined} onChange={(event) => setOrderStartDate(event.target.value)} className="min-h-9 rounded-md border border-[#ded6cc] bg-white px-2.5 text-xs text-[#28241f] outline-none focus:border-[#8b5a36]" />
                </label>
                <label className="grid gap-1 text-[10px] font-semibold text-[#81766b]">To
                  <input type="date" value={orderEndDate} min={orderStartDate || undefined} onChange={(event) => setOrderEndDate(event.target.value)} className="min-h-9 rounded-md border border-[#ded6cc] bg-white px-2.5 text-xs text-[#28241f] outline-none focus:border-[#8b5a36]" />
                </label>
                {(orderStatusFilter !== 'all' || fulfillmentFilter !== 'all' || orderStartDate || orderEndDate || query) && (
                  <button type="button" onClick={() => { setOrderStatusFilter('all'); setFulfillmentFilter('all'); setOrderStartDate(''); setOrderEndDate(''); setQuery('') }} className="min-h-9 px-2 text-xs font-semibold text-[#8b5a36] hover:underline">Clear filters</button>
                )}
              </div>
              <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-xs"><thead className="bg-[#fbfaf7] text-[10px] uppercase tracking-wider text-[#91867a]"><tr><th className="px-5 py-3 font-semibold">Order / date</th><th className="px-5 py-3 font-semibold">Customer</th><th className="px-5 py-3 font-semibold">Items</th><th className="px-5 py-3 font-semibold">Fulfillment</th><th className="px-5 py-3 font-semibold">Total</th><th className="px-5 py-3 font-semibold">Status</th></tr></thead><tbody>{filteredItems.map((order) => <tr key={order._id} className="border-t border-[#f0ece6] align-top"><td className="px-5 py-4"><p className="font-semibold">#{order._id.slice(-6).toUpperCase()}</p><p className="mt-1 text-[#81766b]">{dateLabel(order.createdAt)}</p></td><td className="px-5 py-4"><p className="font-semibold">{order.customer.name}</p><p className="mt-1 text-[#81766b]">{order.customer.email}</p><p className="mt-1 text-[#81766b]">{order.customer.phone}</p></td><td className="max-w-64 px-5 py-4">{order.items.map((item, index) => <p key={`${item.slug}-${index}`} className="mb-1">{item.quantity} × {item.name} <span className="text-[#81766b]">({item.size})</span></p>)}</td><td className="px-5 py-4 capitalize">{order.fulfillment}{order.address && <p className="mt-1 max-w-40 text-[#81766b]">{order.address}</p>}</td><td className="px-5 py-4 font-semibold">{peso(order.total)}</td><td className="px-5 py-4"><select aria-label={`Update order ${order._id} status`} value={order.status} onChange={(event) => changeOrderStatus(order, event.target.value)} className="rounded-md border border-[#ded6cc] bg-white px-2 py-2 text-xs capitalize outline-none focus:border-[#8b5a36]">{orderStatuses.map((status) => <option key={status} value={status}>{status}</option>)}</select></td></tr>)}{!filteredItems.length && <EmptyRow colSpan="6" query={Boolean(query || orderStatusFilter !== 'all' || fulfillmentFilter !== 'all' || orderStartDate || orderEndDate)} />}</tbody></table></div>
            </section>
          ) : (
            <ResourceTable resource={activeSection} items={filteredItems} query={query} setQuery={setQuery} onEdit={(item) => { setError(''); setEditing({ resource: activeSection, item: formatResource(item, activeSection) }) }} onDelete={handleDelete} />
          )}
        </main>
      </div>

      {editing && <ResourceEditor key={`${editing.resource}-${editing.item?._id || 'new'}`} editing={editing} saving={saving} onClose={() => setEditing(null)} onSubmit={handleSave} />}
    </div>
  )
}

function StatCard({ label, value, note, accent }) {
  const accentClasses = { orange: 'bg-[#bd7740]', red: 'bg-[#bb5943]', green: 'bg-[#66865b]', brown: 'bg-[#76553c]' }
  return <article className="flex min-h-32 gap-4 border-y border-[#e1dbd2] bg-white p-4 sm:p-5"><span className={`mt-1 h-8 w-1 shrink-0 ${accentClasses[accent]}`} /><div><p className="text-xs font-medium text-[#81766b]">{label}</p><p className="mt-2 text-2xl font-semibold">{value}</p><p className="mt-1 text-[11px] text-[#9a8f83]">{note}</p></div></article>
}

function StatusLabel({ status }) {
  const colors = { pending: 'bg-[#fff0d9] text-[#9a6429]', confirmed: 'bg-[#eaf0fb] text-[#486a9c]', completed: 'bg-[#e9f2e6] text-[#4c7244]', cancelled: 'bg-[#f8e9e5] text-[#9a4f3d]' }
  return <span className={`inline-block rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize ${colors[status] || colors.pending}`}>{status}</span>
}

function SearchInput({ query, setQuery, label }) {
  return <label className="flex min-h-9 w-full items-center gap-2 rounded-md border border-[#e2dcd3] bg-[#fff] px-3 text-xs text-[#8b8075] sm:w-64"><span aria-hidden="true">⌕</span><span className="sr-only">{label}</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={label} className="min-w-0 flex-1 outline-none placeholder:text-[#a39a90]" /></label>
}

function EmptyRow({ colSpan, query }) {
  return <tr><td colSpan={colSpan} className="px-5 py-10 text-center text-sm text-[#8b8075]">{query ? 'No matching records.' : 'Nothing here yet.'}</td></tr>
}

function ResourceTable({ resource, items, query, setQuery, onEdit, onDelete }) {
  const config = resourceConfig[resource]
  return <section className="border-y border-[#e1dbd2] bg-white">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eee9e2] px-4 py-4 sm:px-5"><div><h2 className="text-sm font-bold">All {config.title.toLowerCase()} <span className="ml-1 font-normal text-[#8b8075]">{items.length}</span></h2><p className="mt-1 text-xs text-[#8b8075]">Edit or remove published store content</p></div><SearchInput query={query} setQuery={setQuery} label={`Search ${config.title.toLowerCase()}`} /></div>
    <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-xs"><thead className="bg-[#fbfaf7] text-[10px] uppercase tracking-wider text-[#91867a]"><tr>{config.columns.map((column) => <th key={column} className="px-5 py-3 font-semibold">{column === 'sizes' ? 'Sizes / prices' : column}</th>)}<th className="px-5 py-3 text-right font-semibold">Actions</th></tr></thead><tbody>{items.map((item) => <tr key={item._id} className="border-t border-[#f0ece6]"><td className="px-5 py-4 font-semibold">{item[config.columns[0]]}</td>{config.columns.slice(1).map((column) => <td key={column} className="max-w-72 px-5 py-4 text-[#746a60]">{column === 'sizes' ? item.sizes.map((size) => `${size.label}: ${peso(size.price)}`).join(' · ') : <span className="line-clamp-2">{item[column]}</span>}</td>)}<td className="px-5 py-4"><div className="flex justify-end gap-2"><button type="button" onClick={() => onEdit(item)} className="rounded border border-[#ded6cc] px-2.5 py-1.5 font-semibold hover:bg-[#f7f3ed]">Edit</button><button type="button" onClick={() => onDelete(resource, item)} className="rounded border border-[#e7c9c0] px-2.5 py-1.5 font-semibold text-[#974b39] hover:bg-[#fff1ed]">Delete</button></div></td></tr>)}{!items.length && <EmptyRow colSpan={config.columns.length + 1} query={query} />}</tbody></table></div>
  </section>
}

function ResourceEditor({ editing, saving, onClose, onSubmit }) {
  const config = resourceConfig[editing.resource]
  const [imageUrl, setImageUrl] = useState(editing.item?.image || '')
  const [imagePreviewError, setImagePreviewError] = useState(false)
  return <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#21150e]/45 p-0 sm:items-center sm:p-5" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section role="dialog" aria-modal="true" aria-labelledby="editor-heading" className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-lg bg-[#fffdfa] p-5 shadow-2xl sm:rounded-lg sm:p-7">
      <div className="mb-5 flex items-start justify-between gap-4"><div><p className="text-[10px] font-bold tracking-[0.18em] text-[#a06b3d]">STORE CONTENT</p><h2 id="editor-heading" className="mt-1 text-xl font-semibold">{editing.item ? 'Edit' : 'Add'} {config.singular}</h2></div><button type="button" onClick={onClose} aria-label="Close editor" className="grid h-8 w-8 place-items-center rounded border border-[#ded6cc] text-lg hover:bg-[#f7f3ed]">×</button></div>
      <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
        {config.fields.map((field) => (
          <label key={field.name} className={`text-xs font-semibold ${field.type === 'textarea' || field.name === 'sizesText' || field.name === 'image' ? 'sm:col-span-2' : ''}`}>
            {field.label}
            {field.type === 'textarea' ? (
              <textarea name={field.name} defaultValue={editing.item?.[field.name] || ''} required={field.required} rows="3" className="mt-1.5 w-full rounded-md border border-[#ded6cc] bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-[#8b5a36]" />
            ) : field.type === 'select' ? (
              <select name={field.name} defaultValue={editing.item?.[field.name] || field.options[0]} required={field.required} className="mt-1.5 min-h-10 w-full rounded-md border border-[#ded6cc] bg-white px-3 text-sm font-normal outline-none focus:border-[#8b5a36]">
                {field.options.map((option) => <option key={option}>{option}</option>)}
              </select>
            ) : (
              <input
                name={field.name}
                type={field.type || 'text'}
                value={field.name === 'image' ? imageUrl : undefined}
                defaultValue={field.name === 'image' ? undefined : editing.item?.[field.name] || ''}
                onChange={field.name === 'image' ? (event) => { setImageUrl(event.target.value); setImagePreviewError(false) } : undefined}
                placeholder={field.placeholder}
                required={field.required}
                className="mt-1.5 min-h-10 w-full rounded-md border border-[#ded6cc] bg-white px-3 text-sm font-normal outline-none focus:border-[#8b5a36]"
              />
            )}
            {field.name === 'image' && (
              <div className="mt-3 grid aspect-[16/7] w-full place-items-center overflow-hidden rounded-md border border-[#e5dfd6] bg-[#f7f3ed]">
                {imageUrl && !imagePreviewError ? (
                  <img key={imageUrl} src={imageUrl} alt="Image preview" onError={() => setImagePreviewError(true)} className="h-full w-full object-cover" />
                ) : (
                  <span className="text-xs font-normal text-[#81766b]">{imagePreviewError ? 'Image could not be loaded' : 'No image preview'}</span>
                )}
              </div>
            )}
          </label>
        ))}
        <div className="mt-2 flex justify-end gap-2 border-t border-[#eee9e2] pt-4 sm:col-span-2"><button type="button" onClick={onClose} className="rounded-md border border-[#ded6cc] px-4 py-2.5 text-sm font-semibold hover:bg-[#f7f3ed]">Cancel</button><button type="submit" disabled={saving} className="rounded-md bg-[#392619] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#563a25] disabled:opacity-60">{saving ? 'Saving…' : 'Save changes'}</button></div>
      </form>
    </section>
  </div>
}

export default AdminDashboardPage