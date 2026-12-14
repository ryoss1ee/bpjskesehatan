"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

type RevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  hover?: boolean;
  as?: "div" | "li" | "section" | "article";
};

export function Reveal({
  children,
  className,
  delay = 0,
  y = 18,
  hover = false,
  as = "div"
}: RevealProps) {
  const motionProps = {
    className,
    initial: { opacity: 0, y },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "0px 0px -60px 0px" },
    transition: { duration: 0.5, delay, ease: EASE },
    whileHover: hover ? { y: -4, transition: { duration: 0.2, ease: EASE } } : undefined
  };

  if (as === "li") return <motion.li {...motionProps}>{children}</motion.li>;
  if (as === "section") return <motion.section {...motionProps}>{children}</motion.section>;
  if (as === "article") return <motion.article {...motionProps}>{children}</motion.article>;
  return <motion.div {...motionProps}>{children}</motion.div>;
}
