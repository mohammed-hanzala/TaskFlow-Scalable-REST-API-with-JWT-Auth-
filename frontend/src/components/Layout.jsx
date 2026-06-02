import Navbar from './Navbar'

export default function Layout({ children }) {
  return (
    <div className="page-wrapper">
      <Navbar />
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}
