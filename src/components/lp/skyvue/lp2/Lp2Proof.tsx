"use client";

import { useRef, useState } from "react";
import { delivered, skyvue, trackRecord } from "@/data/skyvue-landing";
import { projects } from "@/data/projects";
import { films, months, photos, PhotoViewer, PlayIcon } from "../Proof";
import { revealOnEnter, useAnime } from "../lp1/anim";
import { openEnquiry } from "../lp1/EnquiryDrawer";
import "../proof.css";
import "./lp2-proof.css";

/**
 * LP2 · Proof in one screen (13 Dec 2026): SkyVue's monthly drone updates + site photos, and
 * Vaishno's delivered projects + films, behind a two-way switch so both fit in about one
 * viewport on any device. Same footage and facts as LP1 (#progress, #builder) and LP4.
 * Videos: poster first, nothing loads until tapped, muted with controls (no autoplay).
 */

const ongoingBlr = projects.filter((p) => p.city === "Bengaluru" && p.status === "ongoing");

/** One 16:9 player: poster + big play button; shows native controls once playing. Keyed by clip, so switching resets it. */
function Player({ src, poster, label, children }: { src: string; poster: string; label: string; children?: React.ReactNode }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const play = () => {
    const v = ref.current;
    if (!v) return;
    setPlaying(true);
    v.play().catch(() => setPlaying(false));
  };
  return (
    <figure className="sv-p2-player">
      <video
        ref={ref}
        key={src}
        src={src}
        poster={poster}
        muted
        playsInline
        preload="none"
        controls={playing}
        onEnded={() => setPlaying(false)}
        aria-label={label}
      />
      {!playing && (
        <button type="button" className="sv-p2-play" onClick={play} aria-label={`Play: ${label}`}>
          <span className="sv-p2-play-dot">
            <PlayIcon />
          </span>
        </button>
      )}
      {!playing && children ? <figcaption className="sv-p2-cap">{children}</figcaption> : null}
    </figure>
  );
}

function SiteProgress() {
  const [m, setM] = useState(months.length - 1);
  const [photo, setPhoto] = useState<number | null>(null);
  const lastThumb = useRef<HTMLButtonElement | null>(null);
  const cur = months[m];
  const close = () => {
    setPhoto(null);
    lastThumb.current?.focus();
  };
  const step = (d: number) => setPhoto((i) => (i === null ? i : (i + d + photos.length) % photos.length));
  return (
    <div className="sv-p2-grid">
      <div className="min-w-0">
        <Player key={cur.id} src={`/progress/${cur.id}.mp4`} poster={`/progress/${cur.id}.webp`} label={`SkyVue drone update, ${cur.label}`}>
          <span className="sv-p2-chip">{cur.stage}</span>
          <span>{cur.label} drone update</span>
        </Player>
      </div>
      <div className="sv-p2-side min-w-0">
        <div className="sv-p2-months" role="radiogroup" aria-label="Drone update by month">
          {months.map((x, i) => (
            <button key={x.id} type="button" role="radio" aria-checked={i === m} className={i === m ? "is-on" : ""} onClick={() => setM(i)}>
              <span className="sv-p2-m">
                {x.short} <span className="sv-tnum">’26</span>
              </span>
              <span className="sv-p2-s">{i === months.length - 1 ? "Latest" : x.stage}</span>
            </button>
          ))}
        </div>
        <p className="sv-p2-line" aria-live="polite">
          <strong>{cur.label}:</strong> {cur.line}
        </p>
        <p className="sv-p2-k">On site · 27 Oct 2026 <span>Tap to enlarge</span></p>
        <ul className="sv-p2-thumbs">
          {photos.map((p, i) => (
            <li key={p.src}>
              <button
                type="button"
                aria-label={`Enlarge photo: ${p.cap}`}
                onClick={(e) => {
                  lastThumb.current = e.currentTarget;
                  setPhoto(i);
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.src} alt="" loading="lazy" decoding="async" width={320} height={240} />
              </button>
            </li>
          ))}
        </ul>
        <div className="sv-p2-ctas">
          <button type="button" className="sv-btn sv-btn-primary" onClick={() => openEnquiry("proof-progress", "site_visit")}>
            Book my site visit
          </button>
          <a
            className="sv-p2-wa"
            href={`https://wa.me/${skyvue.whatsapp}?text=${encodeURIComponent("Hi, please send me the latest SkyVue construction progress video.")}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Get monthly updates on WhatsApp
          </a>
        </div>
      </div>
      {photo !== null && <PhotoViewer index={photo} onClose={close} onStep={step} />}
    </div>
  );
}

function Delivered() {
  const [f, setF] = useState(0);
  const film = films[f];
  return (
    <div className="sv-p2-grid">
      <div className="min-w-0">
        <Player key={film.id} src={film.src} poster={film.poster} label={film.caption}>
          <span className="sv-p2-chip">Film</span>
          <span>{film.tab}</span>
        </Player>
        <div className="sv-p2-films" role="radiogroup" aria-label="Choose a film">
          {films.map((x, i) => (
            <button key={x.id} type="button" role="radio" aria-checked={i === f} className={i === f ? "is-on" : ""} onClick={() => setF(i)}>
              {x.tab}
            </button>
          ))}
        </div>
      </div>
      <div className="sv-p2-side min-w-0">
        <dl className="sv-p2-stats">
          <div>
            <dt>Families in delivered homes</dt>
            <dd className="sv-tnum">{trackRecord.families}</dd>
          </div>
          <div>
            <dt>Projects delivered</dt>
            <dd className="sv-tnum">{delivered.length}</dd>
          </div>
          <div>
            <dt>Projects in all</dt>
            <dd className="sv-tnum">{trackRecord.projects}</dd>
          </div>
        </dl>
        <p className="sv-p2-k">
          Delivered in Bangalore <span className="sv-p2-swipe">Swipe →</span>
        </p>
        <ul className="sv-p2-projects">
          {delivered.map((p) => (
            <li key={p.name}>
              <span className="sv-p2-pn">{p.name.replace("Vaishno ", "")}</span>
              <span className="sv-p2-pm sv-tnum">
                {p.area} · {p.homes} homes
              </span>
            </li>
          ))}
        </ul>
        {ongoingBlr.length > 0 && (
          <p className="sv-p2-note">
            Under construction: {ongoingBlr.map((p) => `${p.name.replace("Vaishno ", "")} (${p.locality})`).join(", ")}. Source: vaishnoventures.com.
          </p>
        )}
        <div className="sv-p2-ctas">
          <button type="button" className="sv-btn sv-btn-primary" onClick={() => openEnquiry("proof-delivered", "site_visit")}>
            Book my site visit
          </button>
          <a
            className="sv-p2-wa"
            href={`https://wa.me/${skyvue.whatsapp}?text=${encodeURIComponent("Hi, please share the addresses of Vaishno Ventures' delivered projects so I can visit one.")}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Visit a delivered project
          </a>
        </div>
      </div>
    </div>
  );
}

export function Lp2Proof() {
  const ref = useRef<HTMLElement>(null);
  useAnime(ref, revealOnEnter);
  const [tab, setTab] = useState<"site" | "built">("site");
  return (
    <section ref={ref} className="sv-section sv-p2" aria-labelledby="p2-title" id="progress">
      <div className="sv-wrap">
        <div className="sv-p2-head" data-reveal-group>
          <h2 id="p2-title" className="sv-p2-title" data-reveal>
            <span className="sv-eyebrow block">Proof you can check</span>
            <span className="mt-3 block">Watch SkyVue rise. See what we&apos;ve already built.</span>
          </h2>
        </div>
        <div className="sv-p2-tabs" role="tablist" aria-label="Proof">
          <button type="button" role="tab" id="p2-tab-site" aria-selected={tab === "site"} aria-controls="p2-panel" className={tab === "site" ? "is-on" : ""} onClick={() => setTab("site")}>
            <span className="sv-p2-live" aria-hidden="true" />
            SkyVue site progress
          </button>
          <button type="button" role="tab" id="p2-tab-built" aria-selected={tab === "built"} aria-controls="p2-panel" className={tab === "built" ? "is-on" : ""} onClick={() => setTab("built")}>
            Delivered by Vaishno
          </button>
        </div>
        <div id="p2-panel" role="tabpanel" aria-labelledby={tab === "site" ? "p2-tab-site" : "p2-tab-built"} className="sv-p2-panel">
          {tab === "site" ? <SiteProgress /> : <Delivered />}
        </div>
      </div>
    </section>
  );
}
