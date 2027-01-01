"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, Pause, Play } from "lucide-react";
import Link from "@/components/app-link";
import { CopyButton } from "./copy-button";

const ROTATION_DELAY_MS = 22_000;

function ReplyWords({ children }: { children: string }) {
  return children.split(/(\s+)/).map((part, index) =>
    /\S/.test(part) ? <span key={index} data-reply-word>{part}</span> : part,
  );
}

const EXAMPLES = [
  {
    id: "career",
    label: "Elective fit",
    question: "Which Texas A&M statistics minor elective would best prepare me to forecast hourly electricity demand? Who has taught it before?",
    reply: (
      <>
          <p>
            <ReplyWords>{"I’d pick "}</ReplyWords>
            <strong className="font-semibold text-text-heading">
              <ReplyWords>STAT 426, Methods in Time Series Analysis</ReplyWords>
            </strong>
            <ReplyWords>{". The "}</ReplyWords>
            <a
              href="https://catalog.tamu.edu/undergraduate/arts-and-sciences/statistics/minor/"
              className="underline underline-offset-4"
            >
              <ReplyWords>statistics minor lists it as an elective</ReplyWords>
            </a>
            <ReplyWords>{". The course covers forecasting from past observations, which fits hourly electricity demand."}</ReplyWords>
          </p>
          <p>
            <ReplyWords>{"I’d look for "}</ReplyWords>
            <strong className="font-semibold text-text-heading">
              <ReplyWords>Xianyang Zhang</ReplyWords>
            </strong>
            <ReplyWords>{" if he’s teaching it in your term. He taught section 500 in Spring 2026. Check the "}</ReplyWords>
            <Link href="/course/STAT426" className="underline underline-offset-4">
              <ReplyWords>STAT 426 course page</ReplyWords>
            </Link>
            <ReplyWords>{" for upcoming sections. You’ll need STAT 408 and STAT 414 first."}</ReplyWords>
          </p>
      </>
    ),
  },
  {
    id: "workload",
    label: "Syllabus",
    question: "I’m already taking organic chemistry with lab. What’s a lower-workload anthropology elective with no final exam? Check the posted syllabus and past student reviews.",
    reply: (
      <>
        <p>
          <ReplyWords>{"I’d look at "}</ReplyWords>
          <strong className="font-semibold text-text-heading"><ReplyWords>ANTH 205 with Catharina Laporte</ReplyWords></strong>
          <ReplyWords>{". The "}</ReplyWords>
          <a href="https://tamu.simplesyllabus.com/en-US/doc/tvlg4wjqv" className="underline underline-offset-4">
            <ReplyWords>Spring 2026 syllabus for section 509</ReplyWords>
          </a>
          <ReplyWords>{" lists no final exam. Grades came from weekly readings, quizzes, challenges, and in-class exit tickets. The lowest choice challenge was dropped."}</ReplyWords>
        </p>
        <p>
          <Link href="/professor/VGVhY2hlci0xNTEzMjQ1/reviews" className="underline underline-offset-4">
            <ReplyWords>Past student reviews</ReplyWords>
          </Link>
          <ReplyWords>{" describe the weekly work as manageable. This is a good fit if you can keep up each week and want one fewer exam during finals. Check your section’s syllabus before enrolling."}</ReplyWords>
        </p>
      </>
    ),
  },
  {
    id: "schedule",
    label: "Schedule",
    question: "For Spring 2027, fit ENGL 104, ANTH 204, and one of COMM 203, SOCI 205, or ARTS 150. Tuesdays and Thursdays only, no classes before 9 a.m. or after 4 p.m. I already have class from 12:40 to 2:05 p.m. both days.",
    reply: (
      <>
        <p><ReplyWords>I’d pick COMM 203. Here’s a conflict-free lineup for both days.</ReplyWords></p>
        <ul className="space-y-1 border-l-2 border-border pl-3">
          <li><ReplyWords>9:35–10:50 a.m. · ENGL 104, section 502</ReplyWords></li>
          <li><ReplyWords>11:10 a.m.–12:25 p.m. · COMM 203, section 520</ReplyWords></li>
          <li className="text-text-muted"><ReplyWords>12:40–2:05 p.m. · Your existing class</ReplyWords></li>
          <li><ReplyWords>2:20–3:35 p.m. · ANTH 204, section 503</ReplyWords></li>
        </ul>
        <p><ReplyWords>The Tuesday/Thursday SOCI 205 section overlaps your existing class. This lineup leaves 15 minutes on either side of it and ends at 3:35.</ReplyWords></p>
      </>
    ),
  },
];

function animateExample(panel: HTMLElement) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const message = panel.querySelector<HTMLElement>("[data-example-message]");
  const words = panel.querySelectorAll<HTMLElement>("[data-reply-word]");
  const entrance = message?.animate([
    { opacity: 0, transform: "translateY(6px)" },
    { opacity: 1, transform: "translateY(0)" },
  ], { duration: 240, easing: "ease-out" });
  // Reserve the full reply height throughout the animation.
  const stream = Array.from(words, (word, index) => word.animate(
    [{ opacity: 0 }, { opacity: 1 }],
    { delay: 300 + index * 23, duration: 100, fill: "backwards" },
  ));

  return () => {
    entrance?.cancel();
    stream.forEach((animation) => animation.cancel());
  };
}

export function ExampleConversation() {
  const container = useRef<HTMLDivElement>(null);
  const lastAnimated = useRef(-1);
  const [activeIndex, setActiveIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [panelFocused, setPanelFocused] = useState(false);

  useEffect(() => {
    const root = container.current;
    if (!root) return;

    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting && entry.intersectionRatio >= 0.4),
      { threshold: 0.4 },
    );
    observer.observe(root);
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => {
      setReducedMotion(media.matches);
      if (media.matches) {
        root.querySelectorAll("[data-example-message], [data-reply-word]").forEach((element) => {
          element.getAnimations().forEach((animation) => animation.cancel());
        });
      }
    };
    const syncPage = () => setPageVisible(!document.hidden);
    syncMotion();
    syncPage();
    media.addEventListener("change", syncMotion);
    document.addEventListener("visibilitychange", syncPage);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", syncMotion);
      document.removeEventListener("visibilitychange", syncPage);
    };
  }, []);

  useEffect(() => {
    if (!visible || reducedMotion || !pageVisible || hovered || panelFocused || paused) return;
    const timer = window.setTimeout(() => {
      setActiveIndex((index) => (index + 1) % EXAMPLES.length);
    }, ROTATION_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [activeIndex, hovered, pageVisible, panelFocused, paused, reducedMotion, visible]);

  useEffect(() => {
    if (!visible || !pageVisible || reducedMotion || lastAnimated.current === activeIndex) return;
    const panel = container.current?.querySelector<HTMLElement>("[data-example-panel]:not([inert])");
    if (!panel) return;
    lastAnimated.current = activeIndex;
    return animateExample(panel);
  }, [activeIndex, pageVisible, reducedMotion, visible]);

  return (
    <div
      ref={container}
      className="overflow-hidden rounded-xl border border-border bg-card"
      onPointerEnter={(event) => { if (event.pointerType === "mouse") setHovered(true); }}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={(event) => setPanelFocused(event.target.closest("[data-example-panel]") !== null)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPanelFocused(false);
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-3 sm:px-5">
        <div role="group" aria-label="Example chats" className="flex flex-wrap gap-1">
          {EXAMPLES.map((example, index) => (
            <button
              key={example.id}
              type="button"
              aria-pressed={index === activeIndex}
              aria-controls={`mcp-example-${example.id}`}
              onClick={() => {
                setPaused(true);
                setActiveIndex(index);
              }}
              className={`min-h-11 rounded-md border px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                index === activeIndex
                  ? "border-accent bg-raised text-text-heading"
                  : "border-transparent text-text-body hover:bg-raised hover:text-text-heading"
              }`}
            >
              {example.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setPaused((value) => !value)}
          className="inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-sm font-medium text-text-body transition-colors hover:bg-raised hover:text-text-heading focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:hidden"
        >
          {paused ? <Play className="size-4" aria-hidden="true" /> : <Pause className="size-4" aria-hidden="true" />}
          {paused ? "Resume rotation" : "Pause rotation"}
        </button>
      </div>
      <div className="grid">
        {EXAMPLES.map((example, index) => {
          const active = index === activeIndex;
          return (
            <div
              key={example.id}
              id={`mcp-example-${example.id}`}
              data-example-panel
              aria-hidden={!active}
              inert={!active}
              className={`col-start-1 row-start-1 min-w-0 space-y-5 p-4 sm:space-y-6 sm:p-6 ${active ? "" : "invisible"}`}
            >
              <div className="ml-auto flex max-w-[34rem] flex-col items-end gap-2 pl-4 sm:pl-0">
                <p className="text-sm font-medium text-text-body">You</p>
                <p data-example-message className="rounded-2xl rounded-tr-sm bg-raised px-4 py-3 leading-relaxed text-text-heading">
                  {example.question}
                </p>
                <CopyButton value={example.question} label="Copy question" size="md" />
              </div>
              <div className="max-w-[42rem]">
                <div className="mb-3 flex items-center gap-2.5">
                  <span className="grid size-8 place-items-center rounded-full border border-border bg-raised text-text-heading">
                    <Bot className="size-4" strokeWidth={1.5} aria-hidden="true" />
                  </span>
                  <p className="text-sm font-semibold text-text-heading">Example AI reply</p>
                </div>
                <div className="space-y-3 leading-relaxed text-text-body">{example.reply}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
