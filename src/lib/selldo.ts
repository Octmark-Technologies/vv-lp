/**
 * Sell.do CRM push (server only). Every website form lead is sent here as well as to the
 * Google Sheet webhook. Endpoint and field names as given by the Sell.do team (Dec 2026).
 *
 * Env (Vercel → Project → Settings → Environment Variables):
 *   SELLDO_API_KEY  the Sell.do API key (never in code, never sent to the browser)
 *   SELLDO_SRD      optional; defaults to the "Website – Landing page" SRD below
 *
 * Sell.do de-duplicates on the phone number: a repeat enquiry re-engages the existing lead with a
 * new campaign response. Our note also starts with "REPEAT SUBMISSION" when the same browser has
 * enquired before.
 */
const ENDPOINT = "https://app.sell.do/api/leads/create";
/** SRD "Website – Landing page" (Sell.do, 7 Dec 2026). Main website and WhatsApp bot have their own SRDs. */
const LANDING_PAGE_SRD = "6b168c34a4dfa094abe7619f";

type Lead = Record<string, unknown>;

const str = (v: unknown) => (v === undefined || v === null ? "" : String(v)).trim();

/** Sell.do takes the number with its country code. Indian 10-digit numbers get +91. */
export function withCountryCode(phone: string) {
  const d = phone.replace(/\D/g, "");
  if (d.length === 10) return `+91${d}`;
  if (d.length === 12 && d.startsWith("91")) return `+${d}`;
  return `+${d}`;
}

const INTENT: Record<string, string> = {
  enquiry: "Enquiry (floor plans & cost sheet)",
  site_visit: "Site visit",
  payment_schedule: "Pay Your Way quote",
  brochure: "Brochure download",
};

/** Builds the readable note the sales team sees on the lead. */
function note(lead: Lead) {
  const ft = (lead.first_touch ?? {}) as Record<string, unknown>;
  const repeat = Number(lead.repeat_count) || 0;
  const lines = [
    repeat > 0 ? `REPEAT SUBMISSION: enquiry no. ${repeat + 1} from this visitor (previous: ${str(lead.last_submitted_at) || "earlier"})` : "",
    `Project: Vaishno SkyVue`,
    `Request: ${INTENT[str(lead.intent)] ?? str(lead.intent)}`,
    str(lead.home_size) ? `Home size: ${str(lead.home_size)} sq ft` : "",
    str(lead.budget) ? `${str(lead.budget).startsWith("Pay:") ? str(lead.budget) : `Budget: ${str(lead.budget)}`}` : "",
    str(lead.timeline) ? `${str(lead.timeline).startsWith("Start:") ? str(lead.timeline) : `Timeline: ${str(lead.timeline)}`}` : "",
    `Page: ${str(lead.lp_slug) || str(lead.lp_id)} (version: ${str(lead.lp_version) || "default"}) · form: ${str(lead.form_id)}`,
    str(lead.landing_url) ? `Landing URL: ${str(lead.landing_url)}` : "",
    str(lead.referrer) ? `Referrer: ${str(lead.referrer)}` : "",
    str(ft.utm_source) || str(ft.source) ? `First touch: ${[str(ft.utm_source) || str(ft.source), str(ft.utm_medium), str(ft.utm_campaign)].filter(Boolean).join(" / ")}` : "",
    str(lead.utm_term) ? `Keyword: ${str(lead.utm_term)}` : "",
    str(lead.utm_content) ? `Ad: ${str(lead.utm_content)}` : "",
  ];
  return lines.filter(Boolean).join("\n");
}

/**
 * Sends one lead to Sell.do. Never throws: returns true when Sell.do accepted it.
 * Times out after 8 s so the visitor is never kept waiting on the CRM.
 */
export async function pushToSellDo(lead: Lead): Promise<boolean> {
  const key = process.env.SELLDO_API_KEY;
  if (!key) {
    console.warn("[selldo] SELLDO_API_KEY not set; lead not sent to Sell.do");
    return false;
  }
  const ft = (lead.first_touch ?? {}) as Record<string, unknown>;
  const pick = (k: string) => str(lead[k]) || str(ft[k]);

  const p = new URLSearchParams();
  p.set("api_key", key);
  p.set("sell_do[form][lead][name]", str(lead.name));
  p.set("sell_do[form][lead][phone]", withCountryCode(str(lead.phone)));
  if (str(lead.email)) p.set("sell_do[form][lead][email]", str(lead.email));
  p.set("sell_do[campaign][srd]", process.env.SELLDO_SRD || LANDING_PAGE_SRD);
  p.set("sell_do[form][custom][custom_home_size]", str(lead.home_size));
  p.set("sell_do[form][custom][custom_utm_source]", pick("utm_source"));
  p.set("sell_do[form][custom][custom_utm_medium]", pick("utm_medium"));
  p.set("sell_do[form][custom][custom_utm_Campaign]", pick("utm_campaign"));
  p.set("sell_do[form][custom][custom_google_click_id]", pick("gclid") || pick("gbraid") || pick("wbraid"));
  p.set("sell_do[form][custom][custom_meta_click_id]", pick("fbclid"));
  p.set("sell_do[form][note][content]", note(lead));

  try {
    // Sent exactly as Sell.do documents it (query parameters), server to server only.
    const res = await fetch(`${ENDPOINT}?${p.toString()}`, { method: "GET", signal: AbortSignal.timeout(8000), cache: "no-store" });
    const text = await res.text().catch(() => "");
    if (!res.ok) {
      console.error("[selldo] rejected", res.status, text.slice(0, 300));
      return false;
    }
    return true;
  } catch (e) {
    console.error("[selldo] failed", (e as Error).message);
    return false;
  }
}
