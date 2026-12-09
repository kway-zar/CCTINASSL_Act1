import './App.css'
import LandingPage from './pages/customer/LandingPage.jsx'
import ShopPage from './pages/customer/ShopPage.jsx'
import MenuPage from './pages/customer/MenuPage.jsx'
import BlogPage from './pages/customer/BlogPage.jsx'
import AboutPage from './pages/customer/AboutPage.jsx'
import ContactPage from './pages/customer/ContactPage.jsx'
import AdminLoginPage from './pages/admin/AdminLoginPage.jsx'
import AdminDashboardPage from './pages/admin/AdminDashboardPage.jsx'
import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'

function App() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  if (path === '/admin/login') return <AdminLoginPage />
  if (path === '/admin' || path.startsWith('/admin/')) return <AdminDashboardPage />

  const page = path === '/shop'
    ? <ShopPage />
    : path === '/menu'
      ? <MenuPage />
      : path === '/blog'
        ? <BlogPage />
        : path === '/about'
          ? <AboutPage />
          : path === '/contact'
            ? <ContactPage />
            : <LandingPage />

  return (
    <>
      <Navbar />
      {page}
      <Footer />
    </>
  )
}

export default App
