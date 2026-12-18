import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

const LABELS = ["Thinking", "Analyzing", "Reasoning", "Synthesizing"];

export default function LoadingAnimation() {
  const [labelIndex, setLabelIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setLabelIndex((prev) => (prev + 1) % LABELS.length);
    }, 1800);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex items-center gap-3 py-1">
      <div className="relative w-7 h-7 flex items-center justify-center shrink-0">
        <motion.div
          className="absolute inset-0 rounded-full border border-deep-teal/35"
          initial={{ scale: 0.4, opacity: 0.7 }}
          animate={{ scale: 1.6, opacity: 0 }}
          transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
        />
        <span className="w-2.5 h-2.5 rounded-full bg-deep-teal" />
      </div>

      <AnimatePresence mode="wait">
        <motion.span
          key={LABELS[labelIndex]}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.2 }}
          className="text-[13px] font-medium text-ink-secondary"
        >
          {LABELS[labelIndex]}...
        </motion.span>
      </AnimatePresence>
    </div>
  );
}
