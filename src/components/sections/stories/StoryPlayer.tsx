"use client";

import Image from "next/image";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { formatDuration, type Story } from "@/content/stories";
import styles from "./Stories.module.css";

type Status = "idle" | "playing" | "paused" | "ended";

function PlayGlyph() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M8 5.5v13a1 1 0 0 0 1.52.85l10.4-6.5a1 1 0 0 0 0-1.7L9.52 4.65A1 1 0 0 0 8 5.5Z"
        fill="currentColor"
      />
    </svg>
  );
}

function ReplayGlyph() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M3 12a9 9 0 1 0 3-6.7" />
      <path d="M3 4v5h5" />
    </svg>
  );
}

/**
 * Desktop: the player on the left; who is speaking and every story on the
 * right. Tablets and phones: the same three parts, top to bottom.
 *  1. The player: only the video. Each video sits whole on the screen over
 *     a softly blurred copy of its own poster, so portrait and landscape
 *     videos share one frame without black bars. Before it starts there is
 *     one play button in the corner; once it plays, the browser's own
 *     controls take over (keyboard, fullscreen).
 *  2. Who is speaking in the shown video: name, role and what they talk about.
 *  3. Every story as a compact row. The list scrolls inside its column
 *     when there are more stories than fit, so videos can be added to the
 *     content file as they come.
 *
 * Loading: posters only, until the section comes near the screen; then the
 * shown video is preloaded so it starts at once. Nothing plays by itself.
 */
export function StoryPlayer({ items }: { items: readonly Story[] }) {
  const root = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const videoId = useId();
  const [active, setActive] = useState(0);
  const [status, setStatus] = useState<Status>("idle");
  const [progress, setProgress] = useState(0);
  const [buffering, setBuffering] = useState(false);
  const [near, setNear] = useState(false);
  /** Set when a card was chosen: the newly loaded video should play. */
  const playWhenReady = useRef(false);

  const story = items[active];

  // Preload the shown video only once the section is near the screen.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // A newly chosen story: start it as soon as its source is in place.
  useEffect(() => {
    const el = video.current;
    if (!el || !playWhenReady.current) return;
    playWhenReady.current = false;
    el.play().catch(() => setStatus("idle"));
  }, [active]);

  const play = useCallback(() => {
    const el = video.current;
    if (!el) return;
    if (el.ended) el.currentTime = 0;
    el.play().catch(() => setStatus("idle"));
  }, []);

  const choose = (index: number) => {
    const el = video.current;
    if (index === active) {
      if (!el) return;
      if (el.paused) play();
      else el.pause();
      return;
    }
    playWhenReady.current = true;
    setStatus("idle");
    setProgress(0);
    setBuffering(false);
    setActive(index);
  };

  const started = status === "playing" || status === "paused";

  return (
    <div ref={root} className={styles.player}>
      {/* 1. The player: the video alone. */}
      <div
        className={styles.stage}
        data-status={status}
        data-shape={story.video.width > story.video.height ? "wide" : "tall"}
      >
        <Image
          key={story.video.poster}
          className={styles.backdrop}
          src={story.video.poster}
          alt=""
          fill
          sizes="(min-width: 1024px) 50vw, 100vw"
          aria-hidden="true"
        />

        <video
          ref={video}
          id={videoId}
          className={styles.video}
          src={story.video.src}
          poster={story.video.poster}
          width={story.video.width}
          height={story.video.height}
          preload={near ? "auto" : "none"}
          playsInline
          controls={started}
          controlsList="nodownload"
          aria-label={`Video: ${story.name}, ${story.role}`}
          onPlay={() => setStatus("playing")}
          onPause={(event) => {
            if (!event.currentTarget.ended) setStatus("paused");
          }}
          onEnded={() => {
            setStatus("ended");
            setProgress(1);
          }}
          onTimeUpdate={(event) => {
            const { currentTime, duration } = event.currentTarget;
            if (duration > 0) setProgress(currentTime / duration);
          }}
          onWaiting={() => setBuffering(true)}
          onPlaying={() => setBuffering(false)}
          onCanPlay={() => setBuffering(false)}
        />

        {buffering && status === "playing" ? (
          <span className={styles.spinner} aria-hidden="true" />
        ) : null}

        {!started ? (
          <button
            type="button"
            className={styles.play}
            onClick={play}
            aria-controls={videoId}
            aria-label={
              status === "ended"
                ? `Replay ${story.name}’s video`
                : `Play ${story.name}’s video, ${formatDuration(story.video.duration)}`
            }
          >
            <span className={styles.playDisc} aria-hidden="true">
              {status === "ended" ? <ReplayGlyph /> : <PlayGlyph />}
            </span>
            <span className={`${styles.playLength} numeric`} aria-hidden="true">
              {status === "ended"
                ? "Replay"
                : formatDuration(story.video.duration)}
            </span>
          </button>
        ) : null}
      </div>

      <div className={styles.aside}>
        {/* 2. Who is speaking. */}
        <div className={styles.speaker} aria-live="polite">
          <div className={styles.speakerHead}>
            <span className={styles.avatar} aria-hidden="true">
              <Image
                key={story.video.poster}
                src={story.video.poster}
                alt=""
                fill
                sizes="4rem"
              />
            </span>
            <div className={styles.speakerWho}>
              <p className={styles.speakerName}>{story.name}</p>
              <p className={styles.speakerRole}>{story.role}</p>
            </div>
          </div>
          <p className={styles.speakerSummary}>{story.summary}</p>
        </div>

        {/* 3. Every story. */}
        <ul role="list" className={styles.list} aria-label="All stories">
          {items.map((item, index) => {
            const current = index === active;
            const state =
              current && status === "playing"
                ? "Playing"
                : current && status === "paused"
                  ? "Paused"
                  : null;
            return (
              <li key={item.id} className={styles.item}>
                <button
                  type="button"
                  className={styles.card}
                  data-active={current ? "" : undefined}
                  aria-pressed={current}
                  aria-controls={videoId}
                  aria-label={`${item.name}, ${item.role}, ${formatDuration(item.video.duration)}`}
                  onClick={() => choose(index)}
                >
                  <span className={styles.thumb} aria-hidden="true">
                    <Image src={item.video.poster} alt="" fill sizes="7rem" />
                    <span className={styles.thumbPlay}>
                      <PlayGlyph />
                    </span>
                    {/* The shown video's progress, along the thumbnail's foot. */}
                    <span
                      className={styles.progress}
                      style={{ transform: `scaleX(${current ? progress : 0})` }}
                    />
                  </span>

                  <span className={styles.cardText} aria-hidden="true">
                    <span className={styles.cardName}>{item.name}</span>
                    <span className={styles.cardRole}>{item.role}</span>
                    {state ? (
                      <span className={styles.state}>
                        <span className={styles.stateDot} />
                        {state}
                      </span>
                    ) : null}
                  </span>

                  <span
                    className={`${styles.cardLength} numeric`}
                    aria-hidden="true"
                  >
                    {formatDuration(item.video.duration)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
