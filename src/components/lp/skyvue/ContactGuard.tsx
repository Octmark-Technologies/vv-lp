"use client";

import { useEffect, useRef, useState } from "react";
import { skyvue } from "@/data/skyvue-landing";
import "./contactguard.css";

/**
 * Second confirmation before a call or WhatsApp opens (13 Dec 2026, cuts junk calls).
 * Catches every tel: and wa.me link on the page in the capture phase, so the first tap never
 * reaches GTM. Only the confirmed tap is replayed, so GTM and Ads count confirmed contacts only.
 * WhatsApp asks what the visitor wants and pre-fills a qualified message.
 * dataLayer: contact_confirm_shown / contact_confirmed / contact_cancelled (channel: call | whatsapp).
 */
type Pending = { kind: "call" | "whatsapp"; href: string };

const wantOptions = [
  { id: "plans", label: "Floor plans", msg: "Hi, I'm looking for a 3 BHK at Vaishno SkyVue. Please send me the floor plans." },
  { id: "price", label: "Price for my size", msg: "Hi, I'm looking for a 3 BHK at Vaishno SkyVue. Please send me the price for my home size." },
  { id: "visit", label: "A site visit slot", msg: "Hi, I'd like to visit the Vaishno SkyVue site. Please share a site visit slot." },
] as const;

function push(event: string, channel: string) {
  (window.dataLayer = window.dataLayer || []).push({ event, contact_channel: channel, lp_path: location.pathname });
}

export function ContactGuard() {
  const [p, setP] = useState<Pending | null>(null);
  const [want, setWant] = useState<string>("plans");
  const passRef = useRef(false);
  const okRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (passRef.current) return; // the confirmed replay goes through untouched
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a) return;
      const href = a.getAttribute("href") || "";
      const kind = href.startsWith("tel:") ? "call" : /(^https?:\/\/)?(wa\.me|api\.whatsapp\.com)\//.test(href) ? "whatsapp" : null;
      if (!kind) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      setWant("plans");
      setP({ kind, href });
      push("contact_confirm_shown", kind);
    };
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, []);

  const cancel = () => {
    if (p) push("contact_cancelled", p.kind);
    setP(null);
  };

  useEffect(() => {
    if (!p) return;
    okRef.current?.focus();
    const key = (e: KeyboardEvent) => e.key === "Escape" && cancel();
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  });

  const go = () => {
    if (!p) return;
    let href = p.href;
    if (p.kind === "whatsapp") {
      const u = new URL(href.startsWith("http") ? href : `https://${href}`);
      href = `${u.origin}${u.pathname}?text=${encodeURIComponent(wantOptions.find((o) => o.id === want)!.msg)}`; // %20, not +
    }
    push("contact_confirmed", p.kind);
    // Replay as a real link click so GTM's click triggers see the confirmed contact.
    const a = document.createElement("a");
    a.href = href;
    if (p.kind === "whatsapp") {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    }
    a.style.display = "none";
    document.body.appendChild(a);
    passRef.current = true;
    a.click();
    passRef.current = false;
    a.remove();
    setP(null);
  };

  if (!p) return null;
  const call = p.kind === "call";
  return (
    <div className="sv-cg" role="dialog" aria-modal="true" aria-labelledby="sv-cg-t" onClick={cancel}>
      <div className="sv-cg-card" onClick={(e) => e.stopPropagation()}>
        <p id="sv-cg-t" className="sv-cg-t">{call ? "Call the SkyVue sales team?" : "Chat with us on WhatsApp?"}</p>
        {call ? (
          <p className="sv-cg-s">
            For buyers of 3 BHK homes at Vaishno SkyVue, Tellapur. You&apos;ll be calling <strong className="sv-tnum">{skyvue.phoneLabel}</strong>.
          </p>
        ) : (
          <>
            <p className="sv-cg-s">What should we send you?</p>
            <div className="sv-cg-opts" role="radiogroup" aria-label="What should we send you?">
              {wantOptions.map((o) => (
                <button key={o.id} type="button" role="radio" aria-checked={want === o.id} className={want === o.id ? "is-on" : ""} onClick={() => setWant(o.id)}>
                  {o.label}
                </button>
              ))}
            </div>
          </>
        )}
        <div className="sv-cg-btns">
          <button type="button" className="sv-cg-no" onClick={cancel}>
            Not now
          </button>
          <button ref={okRef} type="button" className={`sv-cg-yes ${call ? "" : "is-wa"}`} onClick={go}>
            {call ? "Yes, call now" : "Open WhatsApp"}
          </button>
        </div>
      </div>
    </div>
  );
}
