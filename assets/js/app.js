(function () {
  const config = window.ARTIST_CONFIG || {};
  const artworks = Array.isArray(window.ARTWORKS) ? window.ARTWORKS : [];

  const galleryEl = document.getElementById("gallery-grid");
  const lightboxEl = document.getElementById("lightbox");
  const lbImg = document.getElementById("lb-img");
  const lbPlate = document.getElementById("lb-plate");
  const lbMedium = document.getElementById("lb-medium");
  const lbCounter = document.getElementById("lb-counter");
  const lbInquireBtn = document.getElementById("lb-inquire");
  const lbZoomBtn = document.getElementById("lb-zoom");
  const lbCloseBtn = document.getElementById("lb-close");
  const lbPrevBtn = document.getElementById("lb-prev");
  const lbNextBtn = document.getElementById("lb-next");
  const heroFrameBtn = document.getElementById("hero-frame-trigger");

  let activeIndex = 0;

  function displayLabel(item) {
    return item.title && item.title.trim().length > 0 ? item.title.trim() : item.plate;
  }

  // 1. Render all 13 archival plates into the masonry gallery
  if (galleryEl && artworks.length > 0) {
    const frag = document.createDocumentFragment();
    artworks.forEach((art, idx) => {
      const fig = document.createElement("figure");
      fig.className = "art-card";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "art-trigger";
      btn.setAttribute("aria-label", `Inspect ${displayLabel(art)} in full screen`);
      btn.addEventListener("click", () => openLightbox(idx));

      const imgWrap = document.createElement("div");
      imgWrap.className = "art-img-wrap";

      const img = document.createElement("img");
      img.src = art.src;
      img.alt = art.alt || `${displayLabel(art)} — ${art.medium}`;
      img.loading = idx < 3 ? "eager" : "lazy";
      img.decoding = "async";

      imgWrap.appendChild(img);

      const cap = document.createElement("figcaption");
      cap.className = "art-meta";
      cap.innerHTML = `<span class="art-plate">${displayLabel(art)}</span><span class="art-medium">${art.medium}</span>`;

      btn.appendChild(imgWrap);
      btn.appendChild(cap);
      fig.appendChild(btn);
      frag.appendChild(fig);
    });
    galleryEl.appendChild(frag);
  }

  // 2. Darkroom Lightbox Logic
  function renderLightbox() {
    const item = artworks[activeIndex];
    if (!item) return;
    lbImg.classList.remove("is-zoomed");
    lbZoomBtn.textContent = "Zoom 1.8x";
    lbImg.src = item.src;
    lbImg.alt = item.alt || displayLabel(item);
    lbPlate.textContent = displayLabel(item);
    lbMedium.textContent = item.medium;
    lbCounter.textContent = `${String(activeIndex + 1).padStart(2, "0")} / ${String(artworks.length).padStart(2, "0")}`;
  }

  function openLightbox(idx) {
    activeIndex = (idx + artworks.length) % artworks.length;
    renderLightbox();
    lightboxEl.classList.add("is-open");
    lightboxEl.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    lightboxEl.classList.remove("is-open");
    lightboxEl.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    lbImg.classList.remove("is-zoomed");
  }

  function stepLightbox(delta) {
    activeIndex = (activeIndex + delta + artworks.length) % artworks.length;
    renderLightbox();
  }

  if (heroFrameBtn) {
    heroFrameBtn.addEventListener("click", () => openLightbox(0));
  }

  lbCloseBtn?.addEventListener("click", closeLightbox);
  lbPrevBtn?.addEventListener("click", () => stepLightbox(-1));
  lbNextBtn?.addEventListener("click", () => stepLightbox(1));

  function toggleZoom() {
    const zoomed = lbImg.classList.toggle("is-zoomed");
    lbZoomBtn.textContent = zoomed ? "Fit Screen" : "Zoom 1.8x";
  }

  lbZoomBtn?.addEventListener("click", toggleZoom);
  lbImg?.addEventListener("click", toggleZoom);

  // Close when clicking dark backdrop outside image
  lightboxEl?.addEventListener("click", (e) => {
    if (e.target === lightboxEl || e.target.classList.contains("lightbox-stage")) {
      closeLightbox();
    }
  });

  // Keyboard navigation
  document.addEventListener("keydown", (e) => {
    if (!lightboxEl.classList.contains("is-open")) return;
    if (e.key === "Escape") closeLightbox();
    else if (e.key === "ArrowRight") stepLightbox(1);
    else if (e.key === "ArrowLeft") stepLightbox(-1);
  });

  // Touch swipe navigation on mobile
  let touchStartX = 0;
  lightboxEl?.addEventListener(
    "touchstart",
    (e) => {
      touchStartX = e.changedTouches[0].clientX;
    },
    { passive: true }
  );
  lightboxEl?.addEventListener(
    "touchend",
    (e) => {
      if (lbImg.classList.contains("is-zoomed")) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 48) {
        stepLightbox(dx < 0 ? 1 : -1);
      }
    },
    { passive: true }
  );

  // Pre-fill commission form from Lightbox "Inquire About This Piece"
  lbInquireBtn?.addEventListener("click", () => {
    const item = artworks[activeIndex];
    const refInput = document.getElementById("commission-ref");
    if (refInput && item) {
      refInput.value = `Similar to ${displayLabel(item)} (${item.medium})`;
    }
    closeLightbox();
    document.getElementById("commission")?.scrollIntoView({ behavior: "smooth" });
  });

  // 3. Smart Pre-Filled Commission Builder (WhatsApp + Email, Zero Backend)
  const form = document.getElementById("commission-form");
  const waBtn = document.getElementById("send-whatsapp");
  const emailBtn = document.getElementById("send-email");
  const feedbackEl = document.getElementById("inquiry-feedback");

  function buildMessage() {
    const name = (document.getElementById("client-name")?.value || "").trim() || "A prospective collector";
    const type = document.getElementById("commission-type")?.value || "Single Portrait";
    const size = document.getElementById("commission-size")?.value || "A3 (29.7 × 42 cm)";
    const ref = (document.getElementById("commission-ref")?.value || "").trim();
    const note = (document.getElementById("commission-note")?.value || "").trim();

    const lines = [
      `Hello ${config.artistName || "Gbadebo"},`,
      "",
      `My name is ${name}. I'd like to inquire about a hand-drawn charcoal & graphite commission.`,
      `• Subject: ${type}`,
      `• Preferred Paper Size: ${size}`,
    ];
    if (ref) lines.push(`• Reference / Style: ${ref}`);
    if (note) lines.push(`• Notes: ${note}`);
    lines.push("", "Please let me know your current availability and quote.");
    return lines.join("\n");
  }

  waBtn?.addEventListener("click", () => {
    const text = buildMessage();
    const target = (config.whatsappTarget || "").trim();
    if (!target) {
      feedbackEl.textContent =
        "WhatsApp contact is being finalized — please use Send via Email or add Gbadebo's WhatsApp number in assets/js/artworks.js.";
      return;
    }
    feedbackEl.textContent = "Opening WhatsApp with your pre-filled commission brief...";
    const url = `https://wa.me/${encodeURIComponent(target)}?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  });

  emailBtn?.addEventListener("click", () => {
    const text = buildMessage();
    const email = (config.email || "").trim() || "hello@gbadeboarts.com";
    const subject = `Commission Inquiry — ${config.brandName || "Gbadebo Arts"}`;
    feedbackEl.textContent = `Opening your email app addressed to ${email}...`;
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
  });

  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    if ((config.whatsappTarget || "").trim()) {
      waBtn?.click();
    } else {
      emailBtn?.click();
    }
  });

  // 4. Populate Dynamic Footer Social Links from ARTIST_CONFIG
  const socialsEl = document.getElementById("footer-socials");
  if (socialsEl) {
    const links = [];
    if (config.email) links.push({ label: config.email, href: `mailto:${config.email}`, ext: false });
    if (config.whatsappTarget)
      links.push({ label: "WhatsApp", href: `https://wa.me/${config.whatsappTarget}`, ext: true });
    if (config.instagram) links.push({ label: "Instagram", href: config.instagram, ext: true });
    if (config.tiktok) links.push({ label: "TikTok", href: config.tiktok, ext: true });
    if (config.x) links.push({ label: "X", href: config.x, ext: true });

    socialsEl.innerHTML = links
      .map(
        (l) =>
          `<a href="${l.href}"${l.ext ? ' target="_blank" rel="noopener noreferrer"' : ""}>${l.label}</a>`
      )
      .join("");
  }

  // Year stamp
  const yearEl = document.getElementById("footer-year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
