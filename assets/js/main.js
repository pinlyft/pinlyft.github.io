/* EDIT CONTACT DETAILS HERE ONCE. Public settings only; never add secret keys. */
const CONFIG = Object.freeze({
  // WhatsApp numbers are stored reversed in chunks so the page never shows them as text.
  // To set one: take country code + number (e.g. 14165550123), reverse it, split in chunks.
  wa: { IN: ["7891", "9528", "9719"], CA: ["7891", "9528", "9719"] },
  email: "pinlyft.agency@gmail.com",
  formspreeEndpoint: "https://formspree.io/f/xnpdoraq", // https://formspree.io/f/your_form_id
  founderPhoto: "/assets/img/founder-placeholder.svg" // Change to /assets/img/siddharth.jpg when added.
});

(() => {
  "use strict";
  const IS_CA = document.documentElement.dataset.country === "CA";
  const NICHE = document.documentElement.dataset.niche || "clinic";
  const BUSINESS = {clinic:"a clinic", solar:"a rooftop solar company", hvac:"an HVAC company"}[NICHE] || "a business";
  const message = "Hi Siddharth, I own " + BUSINESS + ". Is my area open? My area: ___";
  const waDigits = (CONFIG.wa[IS_CA ? "CA" : "IN"] || []).join("").split("").reverse().join("");
  const waReady = /^(?:91[6-9]\d{9}|1[2-9]\d{2}[2-9]\d{6})$/.test(waDigits);
  const emailReady = /^[^\s@{}]+@[^\s@{}]+\.[^\s@{}]+$/.test(CONFIG.email);
  const waURL = (clinic = "") => {
    const form = document.querySelector('#application-form[data-form="ontario"]');
    const text = IS_CA && NICHE === "trades"
      ? "Hi Siddharth, I run " + (form?.elements.trade.value || "[trade]") + " in " + (form?.elements.city.value || "[area]") + ", Ontario. Is my area open?"
      : message + (clinic ? " My business is " + clinic + "." : "");
    return "https://wa.me/" + waDigits + "?text=" + encodeURIComponent(text);
  };
  const openWA = (clinic = "") => window.open(waURL(clinic), "_blank", "noopener,noreferrer");
  const contactHelp = document.querySelector("#contact-help");
  document.querySelectorAll("[data-year]").forEach(el => { el.textContent = new Date().getFullYear(); });
  document.querySelectorAll("[data-whatsapp]").forEach(link => {
    if (waReady) {
      link.hidden = false;
      link.addEventListener("click", event => {
        event.preventDefault();
        const appForm = document.querySelector("#application-form");
        const clinicField = link.id === "form-whatsapp" && appForm ? appForm.elements.clinic_name : null;
        openWA(clinicField ? clinicField.value.trim() : "");
      });
    } else if (link.classList.contains("wa-chat") || link.classList.contains("wa-hero")) {
      link.hidden = true;
    } else {
      link.addEventListener("click", event => {
        event.preventDefault();
        contactHelp.hidden = false;
        contactHelp.textContent = "WhatsApp contact is not available yet. Please contact Pinlyft on Instagram: ";
        const instagram = document.createElement("a");
        instagram.href = "https://www.instagram.com/pinlyft"; instagram.textContent = "@pinlyft";
        contactHelp.append(instagram); contactHelp.scrollIntoView({block: "center"});
      });
    }
  });
  document.querySelectorAll("[data-email]").forEach(el => {
    if (emailReady) { el.textContent = CONFIG.email; el.href = "mailto:" + CONFIG.email; }
    else { el.textContent = "Contact Pinlyft on Instagram (email contact pending)"; el.href = "https://www.instagram.com/pinlyft"; }
  });
  const portrait = document.querySelector("[data-founder-photo]");
  if (portrait && CONFIG.founderPhoto !== "/assets/img/founder-placeholder.svg") {
    portrait.addEventListener("error", () => { portrait.src = "/assets/img/founder-placeholder.svg"; portrait.alt = "S monogram placeholder for Siddharth's portrait"; }, {once:true});
    portrait.src = CONFIG.founderPhoto; portrait.alt = "Siddharth, founder of Pinlyft";
  }
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add("visible"); observer.unobserve(entry.target); }
    }), {threshold:0.06});
    document.querySelectorAll(".reveal").forEach(el => { el.classList.add("ready"); observer.observe(el); });
  }
  const form = document.querySelector("#application-form");
  if (!form || form.dataset.form === "ontario") return;
  const submit = document.querySelector("#submit-application");
  const phone = document.querySelector("#phone");
  const feedback = document.querySelector("#form-feedback");
  const feedbackMessage = document.querySelector("#form-message");
  const fallback = document.querySelector("#form-whatsapp");
  const patientNotice = document.querySelector("#patient-message");
  let busy = false, sent = false;
  const customerText = patientNotice ? patientNotice.textContent : "";
  const BLOCKED = {
    "Patient": customerText, "Homeowner": customerText,
    "Employee / sales agent": "This form is for company owners and managers. Please share this page with your owner or director.",
    "Employee / technician": "This form is for company owners and managers. Please share this page with your owner.",
    "Job seeker": "We're not hiring right now. This form is only for company owners and managers."
  };
  const roleValue = () => (form.elements.role ? form.elements.role.value : "");
  const isPatient = () => Object.prototype.hasOwnProperty.call(BLOCKED, roleValue());
  const updateRole = () => {
    if (isPatient()) patientNotice.textContent = BLOCKED[roleValue()];
    patientNotice.hidden = !isPatient();
    submit.disabled = busy || sent || isPatient();
  };
  const val = name => (form.elements[name] ? form.elements[name].value : "");
  // Internal lead score for routing only (never shown to the visitor).
  const leadScore = () => {
    const owner = /^Owner/.test(roleValue());
    const otherArea = /^Other/.test(val("city"));
    if (NICHE === "solar") {
      const registered = /^Registered/.test(val("vendor_status"));
      const small = val("volume") === "0–5";
      if (owner && registered && !small && !otherArea) return "HOT";
      if (val("vendor_status") === "Not registered" || otherArea || (small && !registered)) return "CHECK";
      return "WARM";
    }
    if (NICHE === "hvac") {
      const solo = val("volume") === "Just me";
      const hrsp = /^Yes/.test(val("hrsp_status"));
      if (owner && !solo && !otherArea && (hrsp || val("tssa") === "Yes")) return "HOT";
      if (otherArea || (solo && !hrsp)) return "CHECK";
      return "WARM";
    }
    return "";
  };
  form.querySelectorAll('[name="role"]').forEach(radio => radio.addEventListener("change", updateRole));
  // Two-step form: contact basics first, qualifying questions second. Without JS, everything shows.
  const STEP1 = ["name", "phone", "city"];
  const step2Els = [...form.querySelectorAll(".field, fieldset, label.consent, #submit-application")].filter(el => {
    if (el.matches(".field")) { const c = el.querySelector("input, select, textarea"); return c && !STEP1.includes(c.name); }
    return true;
  });
  const stepLabel = document.createElement("p"); stepLabel.className = "fine form-step"; stepLabel.textContent = "Step 1 of 2: takes 30 seconds";
  const nextBtn = document.createElement("button"); nextBtn.type = "button"; nextBtn.className = "button"; nextBtn.id = "form-next"; nextBtn.textContent = "Continue";
  const firstGrid = form.querySelector(".form-grid");
  if (firstGrid && step2Els.length) {
    firstGrid.before(stepLabel); firstGrid.after(nextBtn);
    step2Els.forEach(el => { el.hidden = true; });
    nextBtn.addEventListener("click", () => {
      const p = normalizePhone(phone.value);
      phone.setCustomValidity(p ? "" : (IS_CA ? "Enter a valid 10-digit Canadian phone number, optionally with +1." : "Enter a valid 10-digit Indian mobile number starting with 6–9, optionally with +91."));
      for (const n of STEP1) { const el = form.elements[n]; if (el && !el.reportValidity()) return; }
      step2Els.forEach(el => { el.hidden = false; });
      nextBtn.remove(); stepLabel.textContent = "Step 2 of 2: a few quick questions so we call the right people first";
      if (typeof window.pinlyftTrack === "function") window.pinlyftTrack("form_step2", { niche: NICHE });
      const first = step2Els.find(el => el.querySelector && el.querySelector("select, input"));
      const f = first && first.querySelector("select, input"); if (f) f.focus();
    });
  }
  updateRole();
  const normalizePhone = value => {
    const cleaned = value.trim().replace(/[\s()-]/g, "");
    if (IS_CA) {
      const digits = cleaned.replace(/^\+?1(?=\d{10}$)/, "");
      return /^[2-9]\d{2}[2-9]\d{6}$/.test(digits) ? "+1" + digits : null;
    }
    return /^(?:\+91)?[6-9]\d{9}$/.test(cleaned) ? "+91" + cleaned.replace(/^\+91/, "") : null;
  };
  phone.addEventListener("input", () => phone.setCustomValidity(""));
  const showFeedback = text => {
    feedbackMessage.textContent = text;
    feedback.hidden = false;
    feedback.focus();
  };
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (busy || sent || isPatient()) { updateRole(); return; }
    if (form.elements._gotcha.value) { showFeedback("We couldn't send this application. Please try again or contact us directly."); return; }
    for (const name of ["name", "clinic_name"]) form.elements[name].value = form.elements[name].value.trim();
    const normalizedPhone = normalizePhone(phone.value);
    phone.setCustomValidity(normalizedPhone ? "" : (IS_CA ? "Enter a valid 10-digit Canadian phone number, optionally with +1." : "Enter a valid 10-digit Indian mobile number starting with 6–9, optionally with +91."));
    if (!form.reportValidity()) return;
    if (!/^https:\/\/formspree\.io\/f\/[a-zA-Z0-9]+$/.test(CONFIG.formspreeEndpoint)) {
      showFeedback("Online applications are not connected yet. Please WhatsApp us instead, or contact @pinlyft on Instagram."); return;
    }
    busy = true; updateRole(); submit.textContent = "Sending…"; form.setAttribute("aria-busy", "true");
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);
    const data = new FormData(form);
    data.set("phone", normalizedPhone);
    const score = leadScore();
    data.set("_subject", "Pinlyft " + (IS_CA ? "CANADA " : "") + (NICHE === "clinic" ? "" : NICHE.toUpperCase() + " ") + (score ? "[" + score + "] " : "") + "— 14-Day Enquiry Sprint application — " + val("city"));
    data.set("niche", NICHE);
    if (score) data.set("lead_score", score);
    data.set("market", IS_CA ? "Canada" : "India");
    data.set("privacy_policy_version", "2026-11-30");
    if (typeof window.pinlyftAttribution === "function") {
      const attribution = window.pinlyftAttribution();
      Object.keys(attribution).forEach(key => data.set(key, attribution[key]));
    }
    try {
      const response = await fetch(CONFIG.formspreeEndpoint, {method:"POST", body:data, headers:{Accept:"application/json"}, signal:controller.signal});
      if (!response.ok) throw new Error("Submission failed");
      sent = true;
      showFeedback(IS_CA ? "Thanks! Siddharth will call or text you within one business day (Mon–Fri, 9am–1pm ET)." : "Thanks! We'll WhatsApp you within working hours (Mon–Sat, 10am–7pm).");
      submit.textContent = "Application sent";
      form.querySelectorAll("input, select").forEach(field => { field.disabled = true; });
      if (typeof window.pinlyftTrack === "function") window.pinlyftTrack("generate_lead", { niche: NICHE, market: IS_CA ? "CA" : "IN", lead_score: score || "n/a", role: roleValue(), clinic_type: form.elements.clinic_type.value, city: form.elements.city.value, heard_from: form.elements.heard_from ? form.elements.heard_from.value : "n/a" });
    } catch (error) {
      showFeedback(error.name === "AbortError" ? "We couldn't confirm delivery in time. Please WhatsApp us to check before submitting again." : "We couldn't send your application. Please try again, or WhatsApp us now.");
      submit.textContent = "Try sending again";
    } finally {
      clearTimeout(timeout); busy = false; form.removeAttribute("aria-busy"); updateRole();
    }
  });
  // Hide the mobile shortcut whenever the application section is on screen.
  // The inline fallback remains available; the floating button cannot cover Submit.
  const floating = document.querySelector(".floating-wa");
  if (floating && "IntersectionObserver" in window) {
    new IntersectionObserver(entries => { floating.hidden = entries[0].isIntersecting; }).observe(document.querySelector("#apply"));
  } else if (floating) { floating.hidden = true; }
})();

/* Analytics and consent live in /assets/js/tracking.js. */

// Native-scroll choreography. No wheel interception or synthetic scroll positions.
(() => {
  const section = document.querySelector('.scroll-story');
  if (!section) return;
  const visual = section.querySelector('.story-visual');
  const chapters = [...section.querySelectorAll('[data-chapter]')];
  const counter = section.querySelector('.scene-counter');
  const hero = document.querySelector('.hero-copy');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = window.matchMedia('(min-width: 701px)');
  let scheduled = false;
  let active = -1;
  function paint() {
    scheduled = false;
    const animated = !motion.matches && desktop.matches;
    let next = 0;
    if (animated) {
      const centre = window.innerHeight * 0.55;
      let closest = Infinity;
      chapters.forEach((chapter, index) => {
        const box = chapter.getBoundingClientRect();
        const distance = Math.abs(box.top + box.height * 0.5 - centre);
        if (distance < closest) { closest = distance; next = index; }
      });
    }
    if (next !== active) {
      active = next;
      visual.dataset.scene = String(next);
      counter.textContent = String(next + 1).padStart(2, '0') + ' / 04';
    }
    if (hero) {
      const progress = animated ? Math.min(window.scrollY / 650, 1) : 0;
      hero.style.transform = 'translateY(' + (progress * -18) + 'px)';
      hero.style.opacity = String(1 - progress * 0.12);
    }
  }
  function requestPaint() {
    if (!scheduled) { scheduled = true; requestAnimationFrame(paint); }
  }
  window.addEventListener('scroll', requestPaint, {passive:true});
  window.addEventListener('resize', requestPaint, {passive:true});
  motion.addEventListener('change', requestPaint);
  desktop.addEventListener('change', requestPaint);
  paint();
})();
