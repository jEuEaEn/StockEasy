import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './App.css'
import { AuthProvider } from './context/AuthContext'
import { Navbar } from './components/layout/Navbar'
import { AdminRoute, ProtectedRoute } from './components/layout/ProtectedRoute'
import { Sidebar } from './components/layout/Sidebar'
import { DashboardPage } from './pages/DashboardPage'
import { InventoryPage } from './pages/InventoryPage'
import { LoginPage } from './pages/LoginPage'
import { ReportsPage } from './pages/ReportsPage'
import { RegisterPage } from './pages/RegisterPage'
import { SalesPage } from './pages/SalesPage'
import { AdminDatabasePage } from './pages/AdminDatabasePage'
import { DocumentationPage } from './pages/DocumentationPage'

function AuthenticatedLayout() {
  return (
    <>
      <Navbar />
      <div className="container-fluid">
        <div className="row app-content-row">
          <aside className="app-sidebar-column p-0">
            <Sidebar />
          </aside>
          <main className="col app-main-column">
            <Routes>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="inventory" element={<InventoryPage />} />
              <Route path="sales" element={<SalesPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="documentation" element={<DocumentationPage />} />
              <Route element={<AdminRoute />}>
                <Route path="database" element={<AdminDatabasePage />} />
              </Route>
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </main>
        </div>
      </div>
    </>
  )
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/*" element={<AuthenticatedLayout />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
