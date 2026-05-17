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

function drawImageCover(canvas, image) {
  if (!canvas || !image) {
    return;
  }

  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.max(1, Math.floor(rect.width * dpr));
  const height = Math.max(1, Math.floor(rect.height * dpr));

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  const context = canvas.getContext("2d");
  if (!context) {
    return;
  }

  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const drawWidth = image.naturalWidth * scale;
  const drawHeight = image.naturalHeight * scale;
  const drawX = (width - drawWidth) / 2;
  const drawY = (height - drawHeight) / 2;

  context.clearRect(0, 0, width, height);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(image, drawX, drawY, drawWidth, drawHeight);
}

async function preloadImage(src) {
  const image = new Image();
  image.decoding = "async";
  image.src = src;

  await new Promise((resolve) => {
    image.onload = resolve;
    image.onerror = resolve;
  });

  if (image.naturalWidth > 0 && "decode" in image) {
    try {
      await image.decode();
    } catch {
      // The image is already usable after onload; decode is only a bonus.
    }
  }

  return image.naturalWidth > 0 ? image : null;
}

export default function FlowerExperience({ flowerFrames }) {
  const [introDone, setIntroDone] = useState(false);
  const [introVisibleCounts, setIntroVisibleCounts] = useState([0, 0]);
  const [chosenFlower, setChosenFlower] = useState(null);
  const [readyFlower, setReadyFlower] = useState(null);
  const [preloadProgress, setPreloadProgress] = useState(null);
  const [frameIndex, setFrameIndex] = useState(0);
  const [toast, setToast] = useState(null);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const canvasRef = useRef(null);
  const loadedImagesRef = useRef({});
  const frameIndexRef = useRef(0);
  const preloadTokenRef = useRef(0);
  const toastTimeoutRef = useRef(null);
  const toastZoneRef = useRef("intro");

  const frames = useMemo(
    () => (readyFlower ? flowerFrames[readyFlower] || [] : []),
    [flowerFrames, readyFlower],
  );

  const showToast = useCallback((message) => {
    window.clearTimeout(toastTimeoutRef.current);
    setToast({ id: Date.now(), message });
    toastTimeoutRef.current = window.setTimeout(() => setToast(null), 2000);
  }, []);

  const drawFrame = useCallback(
    (index) => {
      const images = readyFlower ? loadedImagesRef.current[readyFlower] : null;
      const image = images?.[index];
      drawImageCover(canvasRef.current, image);
    },
    [readyFlower],
  );

  const chooseFlower = useCallback(
    async (flowerId) => {
      const flowerFramesForChoice = flowerFrames[flowerId] || [];
      const token = preloadTokenRef.current + 1;
      preloadTokenRef.current = token;

      setChosenFlower(flowerId);
      setReadyFlower(null);
      frameIndexRef.current = 0;
      setFrameIndex(0);
      setShowBackToTop(false);
      toastZoneRef.current = "loading";

      if (loadedImagesRef.current[flowerId]) {
        setPreloadProgress(null);
        setReadyFlower(flowerId);
        return;
      }

      setPreloadProgress({
        flowerId,
        loaded: 0,
        total: flowerFramesForChoice.length,
      });

      if (flowerFramesForChoice.length === 0) {
        setPreloadProgress(null);
        setReadyFlower(flowerId);
        return;
      }

      const images = new Array(flowerFramesForChoice.length);
      let loadedCount = 0;
      let nextIndex = 0;
      const workerCount = Math.min(10, flowerFramesForChoice.length);

      await Promise.all(
        Array.from({ length: workerCount }, async () => {
          while (nextIndex < flowerFramesForChoice.length) {
            const index = nextIndex;
            nextIndex += 1;
            const image = await preloadImage(flowerFramesForChoice[index]);

            if (preloadTokenRef.current !== token) {
              return;
            }

            images[index] = image;
            loadedCount += 1;
            setPreloadProgress({
              flowerId,
              loaded: loadedCount,
              total: flowerFramesForChoice.length,
            });
          }
        }),
      );

      loadedImagesRef.current[flowerId] = images;

      if (preloadTokenRef.current === token) {
        setPreloadProgress(null);
        setReadyFlower(flowerId);
      }
    },
    [flowerFrames],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => setIntroDone(true), introEndAt);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    return () => window.clearTimeout(toastTimeoutRef.current);
  }, []);

  useEffect(() => {
    if (!readyFlower) {
      return;
    }

    const html = document.documentElement;
    const previousScrollBehavior = html.style.scrollBehavior;

    html.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    frameIndexRef.current = 0;
    setFrameIndex(0);
    setShowBackToTop(false);
    toastZoneRef.current = "start";
    drawFrame(0);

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
  }, [readyFlower, drawFrame, showToast]);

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
    const onScroll = () => {
      if (!readyFlower) {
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

      if (nextIndex !== frameIndexRef.current) {
        frameIndexRef.current = nextIndex;
        setFrameIndex(nextIndex);
      }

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
          showToast("I Love you Babyy \uD83E\uDD17\uD83D\uDC95\uD83D\uDC97");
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
  }, [readyFlower, frames.length, showToast]);

  useEffect(() => {
    drawFrame(frameIndex);
  }, [drawFrame, frameIndex]);

  useEffect(() => {
    const onResize = () => drawFrame(frameIndex);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [drawFrame, frameIndex]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const loadingFlowerLabel =
    flowerOptions.find((flower) => flower.id === preloadProgress?.flowerId)?.label ||
    "Flower";
  const loadingPercent = preloadProgress
    ? Math.round((preloadProgress.loaded / Math.max(preloadProgress.total, 1)) * 100)
    : 0;

  return (
    <main
      className={`experience ${
        introDone && !readyFlower ? "experienceChoosing" : ""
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
          <source src="/flowers/backvid/backvideo.mp4" type="video/mp4" />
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
          introDone && !chosenFlower ? "flowerChooserVisible" : ""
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
                  onClick={() => chooseFlower(flower.id)}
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
                      Add JPG frames to public/flowers/{flower.id}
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
        className={`flowerPreloader ${
          preloadProgress ? "flowerPreloaderVisible" : ""
        }`}
        aria-live="polite"
        aria-label="Loading flower animation"
      >
        <div className="preloaderContent">
          <Rose className="preloaderRose" strokeWidth={1.6} aria-hidden="true" />
          <p className="preloaderTitle">Growing your {loadingFlowerLabel}</p>
          <div className="preloaderTrack" aria-hidden="true">
            <span
              className="preloaderBar"
              style={{ width: `${loadingPercent}%` }}
            />
          </div>
          <p className="preloaderPercent">{loadingPercent}%</p>
        </div>
      </section>

      <section className={`flowerPage ${readyFlower ? "flowerPageVisible" : ""}`}>
        <div
          className="flowerStage"
          aria-label={`${readyFlower || "Flower"} growing while scrolling`}
        >
          {frames.length ? (
            <canvas className="flowerFrame" ref={canvasRef} aria-hidden="true" />
          ) : (
            <div className="flowerPlaceholder">
              <span>Drop JPG frames into</span>
              <strong>public/flowers/{readyFlower || "rose"}</strong>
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

        {readyFlower ? (
          <div className="loveNote" key={readyFlower} aria-live="polite">
            {messageLines.map((line, index) => (
              <p
                className={`typedLine ${index === 1 ? "typedLineWithCaret" : ""}`}
                key={line}
                style={{
                  "--characters": line.length,
                  animationDelay: `${1.2 + index * 3.8}s`,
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
