import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";

interface FAQItem {
  question: string;
  answer: string;
}

interface FAQData {
  [category: string]: FAQItem[];
}

interface FAQProps {
  title?: string;
  subtitle?: string;
  categories: { [key: string]: string };
  faqData: FAQData;
  className?: string;
}

// Main reusable FAQ component
export const FAQ = ({ 
  title = "FAQs",
  subtitle = "Frequently Asked Questions",
  categories,
  faqData,
  className,
  ...props 
}: FAQProps) => {
  const categoryKeys = Object.keys(categories);
  const [selectedCategory, setSelectedCategory] = useState(categoryKeys[0]);

  return (
    <section
      className={cn(
        "relative overflow-hidden bg-black px-4 py-12 text-white",
        className
      )}
      {...props}
    >
      {/* Yellow glow effect at top */}
      <span className="absolute top-0 left-1/2 -translate-x-1/2 h-[300px] w-[400px] bg-[#FFC107]/10 rounded-full blur-3xl pointer-events-none" />
      <FAQHeader title={title} subtitle={subtitle} />
      <FAQTabs 
        categories={categories}
        selected={selectedCategory} 
        setSelected={setSelectedCategory} 
      />
      <FAQList 
        faqData={faqData}
        selected={selectedCategory} 
      />
    </section>
  );
};

const FAQHeader = ({ title, subtitle }: { title: string; subtitle: string }) => (
  <div className="relative z-10 flex flex-col items-center justify-center">
    <span className="mb-8 bg-gradient-to-r from-[#FFC107] to-[#FFC107]/60 bg-clip-text font-medium text-transparent">
      {subtitle}
    </span>
    <h2 className="mb-8 text-5xl font-bold">{title}</h2>
    <span className="absolute -top-[350px] left-[50%] z-0 h-[500px] w-[600px] -translate-x-[50%] rounded-full bg-gradient-to-r from-[#FFC107]/10 to-[#FFC107]/5 blur-3xl" />
  </div>
);

const FAQTabs = ({ 
  categories, 
  selected, 
  setSelected 
}: { 
  categories: { [key: string]: string }; 
  selected: string; 
  setSelected: (key: string) => void;
}) => (
  <div className="relative z-10 flex flex-wrap items-center justify-center gap-4">
    {Object.entries(categories).map(([key, label]) => (
      <button
        key={key}
        onClick={() => setSelected(key)}
        className={cn(
          "relative overflow-hidden whitespace-nowrap rounded-md border px-3 py-1.5 text-sm font-medium transition-colors duration-500",
          selected === key
            ? "border-[#FFC107] text-black"
            : "border-white/20 bg-transparent text-white/70 hover:text-white"
        )}
      >
        <span className="relative z-10">{label}</span>
        <AnimatePresence>
          {selected === key && (
            <motion.span
              initial={{ y: "100%" }}
              animate={{ y: "0%" }}
              exit={{ y: "100%" }}
              transition={{ duration: 0.5, ease: "backIn" }}
              className="absolute inset-0 z-0 bg-gradient-to-r from-[#FFC107] to-[#FFC107]/80"
            />
          )}
        </AnimatePresence>
      </button>
    ))}
  </div>
);

const FAQList = ({ 
  faqData, 
  selected 
}: { 
  faqData: FAQData; 
  selected: string;
}) => (
  <div className="mx-auto mt-12 max-w-3xl">
    <AnimatePresence mode="wait">
      {Object.entries(faqData).map(([category, questions]) => {
        if (selected === category) {
          return (
            <motion.div
              key={category}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.5, ease: "backIn" }}
              className="space-y-4"
            >
              {questions.map((faq, index) => (
                <FAQItem key={index} {...faq} />
              ))}
            </motion.div>
          );
        }
        return null;
      })}
    </AnimatePresence>
  </div>
);

const FAQItem = ({ question, answer }: FAQItem) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <motion.div
      animate={isOpen ? "open" : "closed"}
      className={cn(
        "rounded-xl border transition-colors",
        isOpen ? "bg-white/10 border-[#FFC107]/30" : "bg-white/5 border-white/10"
      )}
    >
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between gap-4 p-4 text-left"
      >
        <span
          className={cn(
            "text-lg font-medium transition-colors",
            isOpen ? "text-white" : "text-white/90"
          )}
        >
          {question}
        </span>
        <motion.span
          variants={{
            open: { rotate: "45deg" },
            closed: { rotate: "0deg" },
          }}
          transition={{ duration: 0.2 }}
        >
          <Plus
            className={cn(
              "h-5 w-5 transition-colors",
              isOpen ? "text-white" : "text-white/70"
            )}
          />
        </motion.span>
      </button>
      <motion.div
        initial={false}
        animate={{ 
          height: isOpen ? "auto" : "0px", 
          marginBottom: isOpen ? "16px" : "0px" 
        }}
        transition={{ duration: 0.3, ease: "easeInOut" }}
        className="overflow-hidden px-4"
      >
        <p className="text-white/80">{answer}</p>
      </motion.div>
    </motion.div>
  );
};

// UNNES Helpdesk Card Component
export const FAQUNNESCard = () => (
  <div className="mx-auto mt-8 mb-12 max-w-3xl rounded-xl border border-[#FFC107]/20 bg-black p-6 text-center relative overflow-hidden">
    {/* Subtle yellow glow */}
    <span className="absolute inset-0 bg-[#FFC107]/5 rounded-xl pointer-events-none" />
    <div className="relative z-10">
      <p className="mb-4 text-white/90">
        Punya pertanyaan tentang layanan UNNES di luar virtual tour? Kunjungi Helpdesk UNNES.
      </p>
      <a
        href="https://unnes.ac.id/helpdesk/"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-lg bg-[#FFC107] px-6 py-3 font-semibold text-black transition hover:bg-[#FFD54F]"
      >
        <span>Buka Helpdesk UNNES</span>
        <ExternalLink size={16} />
      </a>
    </div>
  </div>
);
