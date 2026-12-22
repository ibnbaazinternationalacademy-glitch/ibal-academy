"use client";

import { motion, useScroll, useSpring } from "framer-motion";
import { useEffect, useState } from "react";
import Wordmark from "./Wordmark";

const LINKS = [
  ["Principles", "#principles"],
  ["Colour", "#colour"],
  ["Light", "#light"],
  ["Glass", "#glass"],
  ["Type", "#type"],
  ["Motion", "#motion"],
  ["Noor", "#noor"],
  ["Components", "#components"],
  ["Lab", "#lab"],
];

export default function TopBar() {
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 26 });
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
        scrolled
          ? "backdrop-blur-xl bg-[rgba(2,2,3,0.72)]"
          : "backdrop-blur-none bg-transparent"
      }`}
      style={{
        boxShadow: scrolled ? "inset 0 -1px 0 rgba(255,255,255,0.07)" : "none",
      }}
    >
      {/* luminous reading progress */}
      <motion.div
        className="absolute inset-x-0 top-0 h-[2px] origin-left"
        style={{
          scaleX: progress,
          background:
            "linear-gradient(90deg, rgba(239,230,209,0.75), rgba(170,195,216,0.55))",
        }}
      />
      <nav className="mx-auto flex h-[62px] max-w-[1440px] items-center justify-between px-6 md:px-10">
        <a href="#top" className="transition-opacity hover:opacity-80">
          <Wordmark />
        </a>
        <div className="hidden items-center gap-7 lg:flex">
          {LINKS.map(([label, href]) => (
            <a
              key={href}
              href={href}
              className="text-[0.8rem] text-[var(--l-40)] transition-colors duration-300 hover:text-[var(--l-100)]"
            >
              {label}
            </a>
          ))}
        </div>
        <span className="mono hidden text-[0.66rem] tracking-[0.18em] text-[var(--l-40)] sm:block">
          LUMEN · V1.0
        </span>
      </nav>
    </header>
  );
}
