import { motion, useReducedMotion } from "framer-motion";
import { usePreferences } from "../../stores/preferences";
export function Celebration() {
  const reduced = useReducedMotion(),
    enabled = usePreferences((s) => s.particles);
  if (reduced || !enabled) return null;
  return (
    <div aria-hidden="true" className="confetti">
      {Array.from({ length: 75 }, (_, i) => (
        <motion.i
          key={i}
          style={{
            left: ((i * 37) % 100) + "%",
            background: ["#ffcc57", "#ff527c", "#46dcca", "#bf98ff"][i % 4],
          }}
          initial={{ y: -25 }}
          animate={{ x: ((i * 13) % 38) - 19 + "vw", y: "110dvh", rotate: 800 }}
          transition={{
            duration: 1.9 + (i % 13) * 0.09,
            delay: (i % 9) * 0.09,
            ease: "easeIn",
          }}
        />
      ))}
    </div>
  );
}
