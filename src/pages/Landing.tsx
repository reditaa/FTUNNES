import { Hero } from "@/components/landing/Hero"
import { Navbar } from "@/components/landing/Navbar"

export function Landing() {
  return (
    <div className="min-h-screen w-full bg-[#0b1f3f] text-white">
      <Navbar />
      <main>
        <Hero />
      </main>
    </div>
  )
}
