import { BrowserRouter, Route, Routes } from "react-router-dom"
import { Landing } from "@/pages/Landing"
import { Tour } from "@/pages/Tour"

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/tour" element={<Tour />} />
      </Routes>
    </BrowserRouter>
  )
}
