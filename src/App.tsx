import { BrowserRouter, Route, Routes } from "react-router-dom"
import { Jalan } from "@/pages/Jalan"
import { Landing } from "@/pages/Landing"
import { Tour } from "@/pages/Tour"

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/jalan" element={<Jalan />} />
        <Route path="/tour" element={<Tour />} />
      </Routes>
    </BrowserRouter>
  )
}
