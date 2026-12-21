import { Hero } from "@/components/landing/Hero"
import { Navbar } from "@/components/landing/Navbar"
import { FAQ, FAQUNNESCard } from "@/components/ui/faq-tabs"
import { faqCategories, faqData } from "@/data/faq"

export function Landing() {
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
    </div>
  )
}
