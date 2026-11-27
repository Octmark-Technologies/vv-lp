import { skyvue } from "@/data/skyvue-landing";

type Variant = "page" | "head" | "intro" | "inline";

/**
 * TG RERA compliance box (TG RERA proceedings D6/2031/TG RERA/2025 dated 07.07.2025 and the
 * Section 37 public notice): the competent authority's permission number, the TG RERA
 * registration number and the Authority's website, in the TOP RIGHT corner, boxed in two parts,
 * at a font size equal to or larger than the contact details and address on the page
 * (13px here; footer address 12px; phone-bar labels 13px).
 *
 * Styled like a transparent outlined lockup next to the brand (thin border, no fill):
 *  - "head":   inside the fixed header, far right (desktop, ≥ 1024px)
 *  - "page":   top right under the header, scrolls away (phones and tablets)
 *  - "intro":  under the SkyVue logo in the 570 Homes opening
 *  - "inline": thank-you page header
 */
export function ReraBox({ variant = "page" }: { variant?: Variant }) {
  return (
    <aside className={`sv-rera sv-rera-${variant}`} aria-label="Building permission and TG RERA registration">
      <div className={variant === "page" ? "sv-wrap sv-rera-wrap" : "sv-rera-wrap"}>
        <div className="sv-rera-box">
          <p>
            Permission No. <strong>{skyvue.permit.no}</strong> <span>({skyvue.permit.short})</span>
          </p>
          <p>
            TG RERA Reg. No. <strong>{skyvue.rera}</strong>
            <span className="sv-rera-sep"> · </span>
            <a href="https://rera.telangana.gov.in" target="_blank" rel="noopener noreferrer">
              rera.telangana.gov.in
            </a>
          </p>
        </div>
      </div>
    </aside>
  );
}
