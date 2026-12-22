import { lazy, Suspense, useEffect, useState } from "react"
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom"
import { Landing } from "@/pages/Landing"
import { checkSession } from "@/lib/auth"

const Jalan = lazy(() =>
  import("@/pages/Jalan").then((m) => ({ default: m.Jalan }))
)
const Tour = lazy(() =>
  import("@/pages/Tour").then((m) => ({ default: m.Tour }))
)
const AdminLogin = lazy(() =>
  import("@/pages/AdminLogin").then((m) => ({ default: m.AdminLogin }))
)
const Admin = lazy(() =>
  import("@/pages/Admin").then((m) => ({ default: m.Admin }))
)
const NotFound = lazy(() =>
  import("@/pages/NotFound").then((m) => ({ default: m.NotFound }))
)

function PageFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#07142b] text-sm font-medium text-white/80">
      Memuat halaman...
    </div>
  )
}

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
      <Suspense fallback={<PageFallback />}>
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
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
