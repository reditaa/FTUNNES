import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom"
import { Jalan } from "@/pages/Jalan"
import { Landing } from "@/pages/Landing"
import { Tour } from "@/pages/Tour"
import { AdminLogin } from "@/pages/AdminLogin"
import { Admin } from "@/pages/Admin"
import { checkSession } from "@/lib/auth"
import { useEffect, useState } from "react"

// Pelindung rute untuk halaman admin
function RuteAdmin({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<boolean | null>(null)

  useEffect(() => {
    const verifySession = async () => {
      const isValid = await checkSession()
      setSession(isValid)
    }
    verifySession()
  }, [])

  if (session === null) {
    return null // Loading
  }

  return session ? <>{children}</> : <Navigate to="/admin/login" replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/jalan" element={<Jalan />} />
        <Route path="/tour" element={<Tour />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route
          path="/admin"
          element={
            <RuteAdmin>
              <Admin />
            </RuteAdmin>
          }
        />
      </Routes>
    </BrowserRouter>
  )
}
