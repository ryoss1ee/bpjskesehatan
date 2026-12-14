"use client";

import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";

export function LandingMenu({
  links
}: {
  links: { label: string; href: string }[];
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative lg:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls="landing-menu"
        onClick={() => setOpen((value) => !value)}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#5b7fa3] bg-white px-3 text-sm font-semibold text-[#0b2d4d] transition hover:border-[#0b4d80] hover:bg-[#f0f5fb]"
      >
        {open ? <X size={16} aria-hidden="true" /> : <Menu size={16} aria-hidden="true" />}
        Menu
      </button>

      {open ? (
        <div
          id="landing-menu"
          className="absolute right-0 z-50 mt-2 w-48 rounded-xl border border-[#cfe0ef] bg-white p-1.5 shadow-lg"
        >
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[#3f5c75] hover:bg-[#f0f5fb] hover:text-[#0b4d80]"
            >
              {link.label}
            </a>
          ))}
        </div>
      ) : null}
    </div>
  );
}
