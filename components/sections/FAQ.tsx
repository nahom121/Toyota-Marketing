"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import FestiveSnow from "@/components/ui/FestiveSnow";
import XmasGarlandDivider from "@/components/ui/XmasGarlandDivider";

const faqs = [
  {
    q: "How long will I be there?",
    a: "Each workshop includes a 15-minute check-in and lace-up period followed by a 45-minute lesson, so plan to be there for a total of 1 hour. The time on your ticket is your arrival time, so show up then to get your skates on and get settled. Class will begin 15 minutes after your arrival time. For example, if you booked the 1:00 PM session, arrive at 1:00 PM and class starts at 1:15 PM.",
  },
  {
    q: "Do I bring my own skates?",
    a: "Absolutely! If you have your own skates, bring them. Please make sure your wheels are clean. BYOS (Bring Your Own Skates!) Skate rentals are not available at this pop-up, so please plan to bring a pair or borrow one from a friend.",
  },
  {
    q: "What if I have inlines/rollerblades?",
    a: "Bring them! You're welcome to skate with us and learn!!!",
  },
  {
    q: "What skill level is this for?",
    a: "All levels are welcome, and we mean it. Whether you've never touched a pair of skates in your life or you've been rolling for years, this pop-up is built for you. Michaela's whole mission is to make skating accessible and fun for everyone.",
  },
  {
    q: "Is there an age limit?",
    a: "Houston Skate Project is for ages 8 and up.",
  },
  {
    q: "What should I wear?",
    a: "Wear comfortable clothes you can move in, athletic wear, leggings, joggers, whatever feels good.",
  },
  {
    q: "Will there be music?",
    a: "Yes! Music is a huge part of the Houston Skate Project experience. Expect a curated mix that keeps the energy up all session long.",
  },
  {
    q: "What is the refund policy?",
    a: "All ticket sales are final and non-refundable. In the event that Houston Skate Project cancels or reschedules the pop-up, registered attendees will be offered a refund or the option to transfer their ticket to the rescheduled date.",
  },
  {
    q: "Where is the pop-up located?",
    a: "We host pop-up workshops throughout Houston and surrounding areas, with locations changing regularly!\n\nEach workshop lists its ZIP code at the registration details so you can check the general distance. Exact addresses are emailed after registration.\n\nOur goal is to bring skating to communities all across HTX! 🛼",
  },
  {
    q: "Can I film or record during the workshop?",
    a: "To ensure a safe, supportive, and focused environment for all skaters, personal video recording and filming are strictly prohibited during workshop sessions. Spectators and participants are welcome to take quick photos, but continuous video recording is not permitted. Thank you for respecting the privacy and learning space of our community!",
  },
];

function FAQItem({ q, a, index }: { q: string; a: string; index: number }) {
  const [open, setOpen] = useState(false);
  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.05 }}
      className="border-b border-charcoal/10 last:border-0"
    >
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between py-5 text-left gap-4 group"
      >
        <span className="font-semibold text-charcoal group-hover:text-crimson transition-colors text-base">
          {q}
        </span>
        <motion.div animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.25 }}>
          <ChevronDown className="w-5 h-5 text-ink-muted flex-shrink-0" />
        </motion.div>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <p className="text-ink-secondary text-sm leading-relaxed pb-5 whitespace-pre-line">{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function FAQ() {
  return (
    <section id="faq" className="section-pad bg-cream relative overflow-hidden">
      <div className="absolute top-0 left-0 right-0">
        <XmasGarlandDivider />
      </div>
      <FestiveSnow />

      <div className="max-w-3xl mx-auto container-pad">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <div className="label-tag mx-auto mb-5">🎄 FAQ</div>
          <h2 className="font-display text-4xl md:text-5xl text-charcoal leading-tight">
            Got questions?
            <br />
            <span className="font-script text-crimson" style={{ fontSize: "1.1em" }}>
              We&apos;ve got answers.
            </span>
          </h2>
        </motion.div>

        <div className="bg-cream-light rounded-3xl border border-charcoal/10 px-6 md:px-10 py-2">
          {faqs.map((faq, i) => (
            <FAQItem key={faq.q} q={faq.q} a={faq.a} index={i} />
          ))}
        </div>

      </div>
    </section>
  );
}
