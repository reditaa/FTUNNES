import { useEffect, useState } from "react"
import { Hero } from "@/components/landing/Hero"
import { Navbar } from "@/components/landing/Navbar"
import { Footer } from "@/components/landing/Footer"
import { FAQ, FAQUNNESCard } from "@/components/ui/faq-tabs"
import { faqCategories, faqData as defaultFaqData } from "@/data/faq"

interface ApiFaqRow {
  id: number
  kategori: "umum" | "caraPakai" | "fitur"
  pertanyaan: string
  jawaban: string
  urutan: number
}

export function Landing() {
  const [faqData, setFaqData] = useState(defaultFaqData)

  useEffect(() => {
    const controller = new AbortController()

    const loadFaqs = async () => {
      try {
        const res = await fetch("/api/faq", {
          signal: controller.signal,
          cache: "no-store",
        })
        if (!res.ok) return
        const rows: ApiFaqRow[] = await res.json()
        if (!Array.isArray(rows) || controller.signal.aborted) return

        const grouped: typeof defaultFaqData = {
          umum: [],
          caraPakai: [],
          fitur: [],
        }
        rows.forEach((row) => {
          if (row.kategori in grouped) {
            grouped[row.kategori].push({
              question: row.pertanyaan,
              answer: row.jawaban,
            })
          }
        })
        setFaqData(grouped)
      } catch {
        // Pakai FAQ bawaan jika API gagal
      }
    }

    loadFaqs()
    return () => controller.abort()
  }, [])

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-[#0b1f3f] via-[#051525] to-black text-white">
      <Navbar />
      <main>
        <Hero />
        <FAQ
          title="FAQ Virtual Tour"
          subtitle="Frequently Asked Questions"
          categories={faqCategories}
          faqData={faqData}
        />
        <FAQUNNESCard />
      </main>
      <Footer />
    </div>
  )
}
