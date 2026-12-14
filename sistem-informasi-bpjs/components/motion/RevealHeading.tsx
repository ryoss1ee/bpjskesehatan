"use client";

import { Fragment, useEffect, useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function RevealHeading({
  children,
  className,
  as: Tag = "h2",
  start = "top 85%"
}: {
  children: string;
  className?: string;
  as?: "h1" | "h2" | "h3";
  start?: string;
}) {
  const ref = useRef<HTMLHeadingElement>(null);

  useIsoLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const words = element.querySelectorAll<HTMLElement>("[data-reveal-word]");
    if (!words.length) return;

    const context = gsap.context(() => {
      const options = {
        opacity: 0.08,
        yPercent: 40,
        duration: 0.55,
        ease: "power2.out",
        stagger: 0.055
      };

      const inViewAtMount =
        element.getBoundingClientRect().top < window.innerHeight * 0.9;

      if (inViewAtMount) {
        gsap.from(words, options);
      } else {
        gsap.from(words, {
          ...options,
          scrollTrigger: { trigger: element, start, once: true }
        });
      }
    }, element);

    return () => context.revert();
  }, [start]);

  const words = children.split(" ");

  return (
    <Tag ref={ref} className={className}>
      {words.map((word, index) => (
        <Fragment key={`${word}-${index}`}>
          <span data-reveal-word className="inline-block">
            {word}
          </span>
          {index < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </Tag>
  );
}
