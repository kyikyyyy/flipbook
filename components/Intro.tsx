"use client";

import { useEffect, useMemo, useRef } from "react";
import gsap from "gsap";
import { prefersReducedMotion } from "@/lib/motion";
import type { IntroCopy } from "@/lib/types";

export type IntroStage = "intro" | "morph" | "leaving" | "book";

interface IntroProps {
  copy: IntroCopy;
  stage: IntroStage;
  onNext: () => void;
}

/** Jeda sebelum penghitung mulai berjalan (detik). */
const COUNT_DELAY = 0.6;
/** Lama penghitung berjalan dari 0 → target (detik). */
const COUNT_DURATION = 2.6;

function words(s: string) {
  return s.trim().split(/\s+/);
}

export default function Intro({ copy, stage, onNext }: IntroProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const oldTitleRef = useRef<HTMLSpanElement>(null);
  const newTitleRef = useRef<HTMLSpanElement>(null);
  const tensRef = useRef<HTMLSpanElement>(null);
  const onesRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const counterRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const subRef = useRef<HTMLSpanElement>(null);

  const oldWords = useMemo(() => words(copy.titleOld), [copy.titleOld]);
  const newWords = useMemo(() => words(copy.titleNew), [copy.titleNew]);

  /* -------- count-up 0 → 18, lalu tombol NEXT muncul -------- */
  useEffect(() => {
    const state = { v: 0 };
    const target = Math.min(99, Math.max(1, Math.round(copy.counterTarget) || 1));
    const render = () => {
      const n = Math.round(state.v);
      const s = String(n).padStart(2, "0");
      if (tensRef.current) tensRef.current.textContent = s[0];
      if (onesRef.current) onesRef.current.textContent = s[1];
      if (barRef.current) barRef.current.style.transform = `scaleX(${Math.min(1, n / target)})`;
    };
    if (prefersReducedMotion()) {
      state.v = target;
      render();
      gsap.set(btnRef.current, { autoAlpha: 1, y: 0, scale: 1 });
      return;
    }
    render();
    const tl = gsap.timeline({ delay: COUNT_DELAY });
    tl.to(state, { v: target, duration: COUNT_DURATION, ease: "power2.inOut", onUpdate: render });
    tl.add(() => {
      render();
      if (counterRef.current) {
        gsap.fromTo(
          counterRef.current,
          { scale: 1 },
          { scale: 1.05, duration: 0.2, yoyo: true, repeat: 1, ease: "power2.out", transformOrigin: "50% 50%" },
        );
      }
      gsap.fromTo(
        btnRef.current,
        { autoAlpha: 0, y: 26, scale: 0.94 },
        { autoAlpha: 1, y: 0, scale: 1, duration: 0.8, ease: "power3.out" },
      );
    });
    return () => {
      tl.kill();
    };
  }, [copy.counterTarget]);

  /* -------- morph judul: TEN YEARS AWAY → HAPPY BIRTHDAY -------- */
  useEffect(() => {
    if (stage !== "morph") return;
    const oldChars = oldTitleRef.current ? Array.from(oldTitleRef.current.querySelectorAll<HTMLElement>(".ch")) : [];
    const newChars = newTitleRef.current ? Array.from(newTitleRef.current.querySelectorAll<HTMLElement>(".ch")) : [];
    if (prefersReducedMotion()) {
      gsap.set(oldChars, { autoAlpha: 0 });
      gsap.set(newChars, { rotateX: 0, autoAlpha: 1 });
      gsap.set(btnRef.current, { autoAlpha: 0 });
      if (subRef.current) subRef.current.textContent = copy.subtitleAfter;
      return;
    }
    gsap.set(newChars, { rotateX: 95, autoAlpha: 0 });
    const tl = gsap.timeline();
    tl.to(btnRef.current, { autoAlpha: 0, y: 16, scale: 0.96, duration: 0.32, ease: "power2.in" }, 0);
    tl.to(
      oldChars,
      { rotateX: -95, duration: 0.38, ease: "power2.in", stagger: { each: 0.03, from: "start" } },
      0.04,
    );
    tl.to(
      newChars,
      { rotateX: 0, autoAlpha: 1, duration: 0.48, ease: "power3.out", stagger: { each: 0.03, from: "start" } },
      0.26,
    );
    tl.to(counterRef.current, { scale: 0.94, autoAlpha: 0.55, duration: 0.5, ease: "power2.inOut" }, 0.25);
    tl.to(subRef.current, { autoAlpha: 0, y: -10, duration: 0.28, ease: "power2.in" }, 0.32);
    tl.add(() => {
      if (subRef.current) subRef.current.textContent = copy.subtitleAfter;
    }, 0.62);
    tl.fromTo(
      subRef.current,
      { autoAlpha: 0, y: 12 },
      { autoAlpha: 1, y: 0, duration: 0.5, ease: "power3.out" },
      0.68,
    );
    return () => {
      tl.kill();
    };
  }, [stage, copy.subtitleAfter]);

  /* -------- intro memudar saat buku mulai masuk -------- */
  useEffect(() => {
    if (stage !== "leaving") return;
    if (prefersReducedMotion()) {
      if (rootRef.current) gsap.set(rootRef.current, { autoAlpha: 0 });
      return;
    }
    const tl = gsap.timeline();
    tl.to(rootRef.current, { autoAlpha: 0, y: -30, duration: 0.85, ease: "power2.inOut" }, 0);
    return () => {
      tl.kill();
    };
  }, [stage]);

  const handleNext = () => {
    if (stage !== "intro") return;
    onNext();
  };

  return (
    <div ref={rootRef} className="intro" data-stage={stage}>
      <header className="intro-top">
        <div className="intro-brand">
          <span className="intro-dot" aria-hidden="true" />
          <span>{copy.eyebrowLeft}</span>
        </div>
        <div className="intro-date">{copy.eyebrowRight}</div>
      </header>

      <div className="intro-center">
        <h1 className="intro-title" aria-label={stage === "intro" ? copy.titleOld : copy.titleNew}>
          <span ref={oldTitleRef} className="title-layer title-old" aria-hidden="true">
            {oldWords.map((w, wi) => (
              <span className="title-word" key={wi}>
                {Array.from(w).map((c, ci) => (
                  <span className="ch" key={ci}>
                    {c}
                  </span>
                ))}
              </span>
            ))}
          </span>
          <span ref={newTitleRef} className="title-layer title-new" aria-hidden="true">
            {newWords.map((w, wi) => (
              <span className="title-word" key={wi}>
                {Array.from(w).map((c, ci) => (
                  <span className="ch" key={ci}>
                    {c}
                  </span>
                ))}
              </span>
            ))}
          </span>
        </h1>

        <div ref={counterRef} className="intro-counter">
          <span className="counter-num" aria-hidden="true">
            <span ref={tensRef}>0</span>
            <span ref={onesRef}>0</span>
          </span>
          <span className="counter-meta">
            <span className="counter-label">{copy.counterLabel}</span>
            <span className="counter-track" aria-hidden="true">
              <span ref={barRef} className="counter-fill" />
            </span>
          </span>
        </div>

        <p className="intro-sub">
          <span ref={subRef} className="intro-sub-inner">
            {copy.subtitle}
          </span>
        </p>

        <div className="intro-cta">
          <button ref={btnRef} type="button" className="next-btn" onClick={handleNext}>
            <span className="next-label">{copy.nextLabel}</span>
            <span className="next-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4.5 12h14M11.5 5l7 7-7 7" />
              </svg>
            </span>
          </button>
        </div>
      </div>

      <footer className="intro-bottom" aria-hidden="true">
        <span>20 · 01 · 2027</span>
        <span className="intro-bottom-line" />
        <span>A LITTLE SCRAPBOOK OF US</span>
      </footer>
    </div>
  );
}
