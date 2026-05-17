"use client";

import { ArrowUp, Rose } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const introLines = [
  "Hey my Luluu...",
  "I know you've been carrying pain that you never deserved, and I'm so proud of you for still being here and still trying. You don't have to face this alone my heart. I'm with you, I'm not going anywhere, and you are so deeply loved.",
];

const messageLines = [
  "For every heavy day you survived,",
  "here is one quiet little bloom growing with you.",
];

const flowerOptions = [
  { id: "rose", label: "Rose" },
  { id: "edelweiss", label: "Edelweiss" },
];

const floatingPieces = [
  { left: "8%", top: "18%", size: 28, delay: "0s", duration: "10s" },
  { left: "18%", top: "70%", size: 22, delay: "1.7s", duration: "8s" },
  { left: "78%", top: "22%", size: 34, delay: "2.2s", duration: "12s" },
  { left: "88%", top: "64%", size: 24, delay: "0.8s", duration: "9s" },
  { left: "46%", top: "12%", size: 24, delay: "3.1s", duration: "11s" },
  { left: "58%", top: "82%", size: 20, delay: "4s", duration: "10s" },
  { left: "32%", top: "34%", size: 18, delay: "5.2s", duration: "13s" },
  { left: "70%", top: "48%", size: 26, delay: "6.1s", duration: "10.5s" },
];

const introTimings = [
  {
    delay: 700,
    typeDuration: 1200,
    animationDuration: 4400,
  },
  {
    delay: 5400,
    typeDuration: 7600,
    animationDuration: 14800,
  },
];

const introEndAt =
  Math.max(
    ...introTimings.map((timing) => timing.delay + timing.animationDuration),
  ) + 400;

export default function FlowerExperience() {
  const [introDone, setIntroDone] = useState(false);
  const [introVisibleCounts, setIntroVisibleCounts] = useState([0, 0]);
  const [selectedFlower, setSelectedFlower] = useState(null);
  const [flowerFrames, setFlowerFrames] = useState({
    rose: [],
    edelweiss: [],
  });
  const [frameIndex, setFrameIndex] = useState(0);
  const [toast, setToast] = useState(null);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const toastTimeoutRef = useRef(null);
  const toastZoneRef = useRef("intro");

  const frames = useMemo(
    () => (selectedFlower ? flowerFrames[selectedFlower] || [] : []),
    [flowerFrames, selectedFlower],
  );
  const currentFrame = useMemo(() => frames[frameIndex], [frames, frameIndex]);

  const showToast = useCallback((message) => {
    window.clearTimeout(toastTimeoutRef.current);
    setToast({ id: Date.now(), message });
    toastTimeoutRef.current = window.setTimeout(() => setToast(null), 2000);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setIntroDone(true), introEndAt);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    return () => window.clearTimeout(toastTimeoutRef.current);
  }, []);

  useEffect(() => {
    if (!selectedFlower) {
      return;
    }

    const html = document.documentElement;
    const previousScrollBehavior = html.style.scrollBehavior;

    html.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    setFrameIndex(0);
    setShowBackToTop(false);
    toastZoneRef.current = "start";

    const restoreFrame = window.requestAnimationFrame(() => {
      html.style.scrollBehavior = previousScrollBehavior;
    });
    const toastTimer = window.setTimeout(() => {
      showToast("Scroll Down to get your flower");
    }, 450);

    return () => {
      window.cancelAnimationFrame(restoreFrame);
      window.clearTimeout(toastTimer);
      html.style.scrollBehavior = previousScrollBehavior;
    };
  }, [selectedFlower, showToast]);

  useEffect(() => {
    let animationFrame = 0;
    const startedAt = performance.now();

    const tick = (now) => {
      const elapsed = now - startedAt;

      setIntroVisibleCounts(
        introLines.map((line, index) => {
          const timing = introTimings[index];

          if (elapsed < timing.delay) {
            return 0;
          }

          const progress = Math.min(
            (elapsed - timing.delay) / timing.typeDuration,
            1,
          );

          return Math.ceil(progress * line.length);
        }),
      );

      if (elapsed < introEndAt) {
        animationFrame = requestAnimationFrame(tick);
      }
    };

    animationFrame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animationFrame);
  }, []);

  useEffect(() => {
    let alive = true;

    Promise.all(
      flowerOptions.map((flower) =>
        fetch(`/api/frames?flower=${flower.id}`)
          .then((response) => response.json())
          .then((data) => [
            flower.id,
            Array.isArray(data.frames) ? data.frames : [],
          ]),
      ),
    )
      .then((entries) => {
        if (alive) {
          setFlowerFrames(Object.fromEntries(entries));
        }
      })
      .catch(() => {
        if (alive) {
          setFlowerFrames({ rose: [], edelweiss: [] });
        }
      });

    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const onScroll = () => {
      if (!selectedFlower) {
        setFrameIndex(0);
        setShowBackToTop(false);
        return;
      }

      const scrollableHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const progress =
        scrollableHeight > 0 ? window.scrollY / scrollableHeight : 0;
      const boundedProgress = Math.min(Math.max(progress, 0), 1);
      const nextIndex = Math.round(
        boundedProgress * Math.max(frames.length - 1, 0),
      );

      setFrameIndex(nextIndex);

      const nextZone =
        boundedProgress >= 0.985
          ? "end"
          : boundedProgress <= 0.015
            ? "start"
            : "middle";

      setShowBackToTop(nextZone === "end");

      if (nextZone !== toastZoneRef.current) {
        toastZoneRef.current = nextZone;

        if (nextZone === "start") {
          showToast("Scroll Down to get your flower");
        }

        if (nextZone === "end") {
          showToast("I Love you Babyy 🤗💕💗");
        }
      }
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [selectedFlower, frames.length, showToast]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <main
      className={`experience ${
        introDone && !selectedFlower ? "experienceChoosing" : ""
      }`}
    >
      <div className="pageVignette" aria-hidden="true" />

      <section className={`intro ${introDone ? "introHidden" : ""}`}>
        <video
          className="introVideo"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
        >
          <source src="/api/backvid" type="video/mp4" />
        </video>

        {introLines.map((line, index) => (
          <p
            className={`introText ${
              index === 0 ? "introTextPrimary" : "introTextSecondary"
            }`}
            key={line}
            style={{
              animationDelay: `${introTimings[index].delay}ms`,
              animationDuration: `${introTimings[index].animationDuration}ms`,
            }}
          >
            {index === 0 ? (
              <>
                <span>{line.slice(0, introVisibleCounts[index])}</span>
                <span
                  className={`introCaret ${
                    introVisibleCounts[index] >= line.length
                      ? "introCaretCalm"
                      : ""
                  }`}
                  aria-hidden="true"
                />
              </>
            ) : (
              <span>{line}</span>
            )}
          </p>
        ))}
      </section>

      <section
        className={`flowerChooser ${
          introDone && !selectedFlower ? "flowerChooserVisible" : ""
        }`}
        aria-label="Choose a flower"
      >
        <div className="chooserContent">
          <p className="chooserEyebrow">Choose your flower</p>
          <div className="chooserGrid">
            {flowerOptions.map((flower) => {
              const framesForFlower = flowerFrames[flower.id] || [];
              const preview = framesForFlower[framesForFlower.length - 1];

              return (
                <button
                  className="flowerChoice"
                  type="button"
                  key={flower.id}
                  onClick={() => setSelectedFlower(flower.id)}
                >
                  {preview ? (
                    <img
                      className="flowerChoiceImage"
                      src={preview}
                      alt={`${flower.label} final frame`}
                      draggable="false"
                    />
                  ) : (
                    <span className="flowerChoiceMissing">
                      Add JPG frames to flowers/{flower.id}
                    </span>
                  )}
                  <span className="flowerChoiceLabel">{flower.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section
        className={`flowerPage ${selectedFlower ? "flowerPageVisible" : ""}`}
      >
        <div
          className="flowerStage"
          aria-label={`${selectedFlower || "Flower"} growing while scrolling`}
        >
          {currentFrame ? (
            <img className="flowerFrame" src={currentFrame} alt="" draggable="false" />
          ) : (
            <div className="flowerPlaceholder">
              <span>Drop JPG frames into</span>
              <strong>flowers/{selectedFlower || "rose"}</strong>
            </div>
          )}
        </div>

        <div className="floatingMagic" aria-hidden="true">
          {floatingPieces.map((piece, index) => (
            <span
              className={`floatingPiece floatingPiece${index + 1}`}
              key={`rose-${index}`}
              style={{
                "--left": piece.left,
                "--top": piece.top,
                "--size": `${piece.size}px`,
                "--delay": piece.delay,
                "--duration": piece.duration,
              }}
            >
              <Rose strokeWidth={1.8} />
            </span>
          ))}
        </div>

        {selectedFlower ? (
          <div className="loveNote" key={selectedFlower} aria-live="polite">
            {messageLines.map((line, index) => (
              <p
                className={`typedLine ${index === 1 ? "typedLineWithCaret" : ""}`}
                key={line}
                style={{
                  "--characters": line.length,
                  animationDelay: `${1.2 + index * 3.8}s`,
                  fontSize: `18px`,
                }}
              >
                {line}
              </p>
            ))}
          </div>
        ) : null}

        <div className="toastRegion" aria-live="polite" aria-atomic="true">
          {toast ? (
            <div className="glassToast" key={toast.id}>
              {toast.message}
            </div>
          ) : null}
        </div>

        <button
          className={`backToTopButton ${showBackToTop ? "backToTopVisible" : ""}`}
          type="button"
          aria-label="Go to top"
          onClick={scrollToTop}
        >
          <ArrowUp strokeWidth={2.2} />
        </button>
      </section>
    </main>
  );
}
