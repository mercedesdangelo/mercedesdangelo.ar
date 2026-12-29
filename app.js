(() => {
  "use strict";

  const MOBILE_BP = 812;
  const LANG_STORAGE_KEY = "pm_site_lang";

  const UI_STRINGS = {
    es: {
      works: "Trabajos",
      info: "Info",
      cv: "CV",
      contact: "Contacto",
      instagram: "Instagram",
      mail: "Mail",
      phone: "Teléfono",
      socials: "RRSS",
      downloadCv: "Descargar PDF",
      generatingPdf: "Generando PDF…",
      copy: "Copiar",
      copied: "Copiado",
      closeContact: "Cerrar contacto",
      soundOn: "Sonido",
      soundOff: "Silenciar",
      loadError: "No se pudo cargar el contenido del sitio. Verificá que content/site.json esté disponible.",
      langSep: " / ",
    },
    en: {
      works: "Works",
      info: "Info",
      cv: "CV",
      contact: "Contact",
      instagram: "Instagram",
      mail: "Email",
      phone: "Phone",
      socials: "Socials",
      downloadCv: "Download PDF",
      generatingPdf: "Generating PDF…",
      copy: "Copy",
      copied: "Copied",
      closeContact: "Close contact",
      soundOn: "Sound",
      soundOff: "Mute",
      loadError: "Could not load site content. Please check that content/site.json is available.",
      langSep: " / ",
    },
  };

  function getInitialLang() {
    try {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === "es" || saved === "en") return saved;
    } catch {
      // Ignore storage errors
    }
    return "es";
  }

  const state = {
    data: null,
    lang: getInitialLang(),
    view: "landing",
    activeProjectId: null,
    contactOpen: false,
    shuffledCovers: [],
    targetScrollLeft: 0,
    rafId: null,
    isWheelAnimating: false,
    analyticsId: null,
    lastTrackedPath: null,
  };

  const els = {
    html: document.documentElement,
    body: document.body,
    viewLanding: document.getElementById("viewLanding"),
    viewTrabajos: document.getElementById("viewTrabajos"),
    viewInfo: document.getElementById("viewInfo"),
    viewCv: document.getElementById("viewCv"),
    cvZoneLeft: document.getElementById("cvZoneLeft"),
    cvZoneRight: document.getElementById("cvZoneRight"),
    landingAbout: document.getElementById("landingAbout"),
    landingTrack: document.getElementById("landingTrack"),
    worksList: document.getElementById("worksList"),
    worksGalleryCol: document.getElementById("worksGalleryCol"),
    wptName: document.getElementById("wptName"),
    wptType: document.getElementById("wptType"),
    wptYear: document.getElementById("wptYear"),
    workDescription: document.getElementById("workDescription"),
    workLinkWrap: document.getElementById("workLinkWrap"),
    workLink: document.getElementById("workLink"),
    worksGallery: document.getElementById("worksGallery"),
    infoAboutTitle: document.getElementById("infoAboutTitle"),
    infoAboutBody: document.getElementById("infoAboutBody"),
    infoBioTitle: document.getElementById("infoBioTitle"),
    infoBioBody: document.getElementById("infoBioBody"),
    infoMethTitle: document.getElementById("infoMethTitle"),
    infoMethBody: document.getElementById("infoMethBody"),
    infoServTitle: document.getElementById("infoServTitle"),
    infoServList: document.getElementById("infoServList"),
    contactBackdrop: document.getElementById("contactBackdrop"),
    contactDrawer: document.getElementById("contactDrawer"),
    contactTitle: document.getElementById("contactTitle"),
    contactClose: document.getElementById("contactClose"),
    contactNote: document.getElementById("contactNote"),
    contactEmailLabel: document.getElementById("contactEmailLabel"),
    contactEmail: document.getElementById("contactEmail"),
    contactInstagrams: document.getElementById("contactInstagrams"),
    copyEmailBtn: document.getElementById("copyEmailBtn"),
    navHome: document.getElementById("navHome"),
    navHomeFull: document.getElementById("navHomeFull"),
    navTrabajos: document.getElementById("navTrabajos"),
    navInfo: document.getElementById("navInfo"),
    navCv: document.getElementById("navCv"),
    navContacto: document.getElementById("navContacto"),
    navLang: document.getElementById("navLang"),
    langEs: document.getElementById("langEs"),
    langEn: document.getElementById("langEn"),
    navInstagram: document.getElementById("navInstagram"),
  };

  const isMobile = () => window.innerWidth <= MOBILE_BP;

  /* ===========================
     UTILITIES
     =========================== */

  function getText(val, lang = state.lang) {
    if (!val) return "";
    if (typeof val === "string") return val;
    if (typeof val === "object") {
      return val[lang] || val.es || val.en || "";
    }
    return String(val);
  }

  function shuffleArray(items) {
    const arr = items.slice();
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function createPicture(imgData, { eager = false, highPriority = false } = {}) {
    const picture = document.createElement("picture");
    if (imgData.avif) {
      const source = document.createElement("source");
      source.type = "image/avif";
      source.srcset = imgData.avif;
      picture.appendChild(source);
    }

    const img = document.createElement("img");
    img.src = imgData.src;
    img.alt = imgData.alt || "";
    if (imgData.width) img.width = imgData.width;
    if (imgData.height) img.height = imgData.height;
    img.loading = eager ? "eager" : "lazy";
    img.decoding = eager ? "sync" : "async";
    if (highPriority) {
      img.setAttribute("fetchpriority", "high");
    }
    img.draggable = false;

    const reveal = () => img.classList.add("is-loaded");
    img.addEventListener("load", reveal, { once: true });
    img.addEventListener("error", reveal, { once: true });

    picture.appendChild(img);

    if (img.complete && img.naturalWidth > 0) {
      reveal();
    }

    return picture;
  }

  function parseHash() {
    const raw = window.location.hash.replace(/^#\/?/, "").trim();
    if (!raw) return { view: "landing", projectId: null };
    const [section, slug] = raw.split("/");
    if (section === "trabajos") {
      return { view: "trabajos", projectId: slug || null };
    }
    if (section === "info") {
      return { view: "info", projectId: null };
    }
    if (section === "cv") {
      return { view: "cv", projectId: null };
    }
    return { view: "landing", projectId: null };
  }

  function setHash(value, replace = false) {
    const target = value ? `#${value}` : window.location.pathname + window.location.search;
    if (replace) {
      window.history.replaceState(null, "", target);
    } else if (window.location.hash !== (value ? `#${value}` : "")) {
      window.history.pushState(null, "", target);
    }
  }

  /* ===========================
     GOOGLE ANALYTICS 4 (DYNAMIC)
     =========================== */

  function initAnalytics(analyticsConfig) {
    if (!analyticsConfig || typeof analyticsConfig !== "object") return;
    const id = String(analyticsConfig.measurementId || "").trim();
    if (!/^G-[A-Z0-9]+$/i.test(id)) return;
    if (state.analyticsId === id) return;

    state.analyticsId = id;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };

    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
    document.head.appendChild(script);

    window.gtag("js", new Date());
    window.gtag("config", id, { send_page_view: false });
  }

  function trackPageView(viewName, projectId = null) {
    if (!state.analyticsId || typeof window.gtag !== "function") return;
    let pagePath = "/";
    if (viewName === "trabajos") {
      pagePath = projectId ? `/trabajos/${projectId}` : "/trabajos";
    } else if (viewName === "info") {
      pagePath = "/info";
    } else if (viewName === "cv") {
      pagePath = "/cv";
    }
    if (state.lastTrackedPath === pagePath) return;
    state.lastTrackedPath = pagePath;

    window.gtag("event", "page_view", {
      page_path: pagePath,
      page_title: document.title,
      page_location: `${window.location.origin}${pagePath}`,
    });
  }

  /* ===========================
     DATA LOADING
     =========================== */

  async function loadSiteData() {
    const res = await fetch(`content/site.json?v=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) {
      throw new Error(`No se pudo cargar content/site.json (${res.status})`);
    }
    return res.json();
  }

  function normalizeUrl(raw) {
    const u = String(raw || "").trim();
    if (!u) return "";
    if (/^https?:\/\//i.test(u)) return u;
    return `https://${u}`;
  }

  function formatUrlLabel(raw, customLabel) {
    const lbl = String(customLabel || "").trim();
    if (lbl) return lbl;
    const clean = String(raw || "")
      .trim()
      .replace(/^https?:\/\/(www\.)?/i, "")
      .replace(/\/$/, "");
    return clean ? `${clean} ↗` : "";
  }

  function applyMetaAndUiStrings(data) {
    const t = UI_STRINGS[state.lang] || UI_STRINGS.es;
    els.html.lang = state.lang;

    if (data.site) {
      if (data.site.title) document.title = data.site.title;
      if (data.site.brandLabel) {
        els.navHomeFull.textContent = String(data.site.brandLabel);
      }
      const desc = getText(data.site.description);
      if (desc) {
        const meta = document.querySelector('meta[name="description"]');
        if (meta) meta.setAttribute("content", desc);
        const ogMeta = document.querySelector('meta[property="og:description"]');
        if (ogMeta) ogMeta.setAttribute("content", desc);
      }
    }

    els.navTrabajos.textContent = t.works;
    els.navInfo.textContent = t.info;
    els.navCv.textContent = t.cv;
    els.navContacto.textContent = t.contact;
    els.navInstagram.textContent = t.instagram;

    els.langEs.classList.toggle("is-lang-active", state.lang === "es");
    els.langEn.classList.toggle("is-lang-active", state.lang === "en");

    els.contactTitle.textContent = t.contact.toUpperCase();
    els.contactEmailLabel.textContent = t.mail;
    els.copyEmailBtn.textContent = t.copy;
    els.contactClose.setAttribute("aria-label", t.closeContact);

    if (data.contact) {
      const email = data.contact.email || "dangelomercedes@gmail.com";
      els.contactEmail.textContent = email;
      els.contactEmail.href = `mailto:${email}`;

      const igList =
        Array.isArray(data.contact.instagrams) && data.contact.instagrams.length
          ? data.contact.instagrams
          : [
              {
                handle: data.contact.instagramHandle || "@estudio_pm_estudio",
                url: data.contact.instagramUrl || "https://www.instagram.com/estudio_pm_estudio/",
              },
            ];

      const igFrag = document.createDocumentFragment();
      igList.forEach((ig) => {
        if (!ig || (!ig.handle && !ig.url)) return;
        const a = document.createElement("a");
        a.className = "contact-link";
        a.href = normalizeUrl(ig.url) || `https://www.instagram.com/${String(ig.handle).replace(/^@/, "")}/`;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = ig.handle || ig.url;
        igFrag.appendChild(a);
      });
      els.contactInstagrams.replaceChildren(igFrag);

      const primaryIg = igList[0];
      els.navInstagram.href =
        (primaryIg && normalizeUrl(primaryIg.url)) ||
        data.contact.instagramUrl ||
        "https://www.instagram.com/estudio_pm_estudio/";

      const note = getText(data.contact.note).trim();
      if (note) {
        els.contactNote.textContent = note;
        els.contactNote.hidden = false;
      } else {
        els.contactNote.hidden = true;
      }
    }
  }

  /* ===========================
     LANDING RENDER & SCROLL
     =========================== */

  function renderLandingAbout(data) {
    els.landingAbout.textContent = getText(data.landing && data.landing.about);
  }

  function renderLandingGallery(data) {
    const covers = Array.isArray(data.covers) ? data.covers : [];
    state.shuffledCovers = shuffleArray(covers);

    const frag = document.createDocumentFragment();
    state.shuffledCovers.forEach((cover, index) => {
      const slide = document.createElement("div");
      slide.className = "cover-slide";
      slide.appendChild(
        createPicture(cover, {
          eager: index < 4,
          highPriority: index < 4,
        })
      );
      frag.appendChild(slide);
    });

    els.landingTrack.replaceChildren(frag);
    els.landingTrack.scrollLeft = 0;
    state.targetScrollLeft = 0;
  }

  function maxTrackScroll() {
    return Math.max(0, els.landingTrack.scrollWidth - els.landingTrack.clientWidth);
  }

  function stepWheelScroll() {
    const current = els.landingTrack.scrollLeft;
    const diff = state.targetScrollLeft - current;
    if (Math.abs(diff) < 0.6) {
      els.landingTrack.scrollLeft = state.targetScrollLeft;
      state.isWheelAnimating = false;
      state.rafId = null;
      return;
    }
    els.landingTrack.scrollLeft = current + diff * 0.22;
    state.rafId = window.requestAnimationFrame(stepWheelScroll);
  }

  function setupLandingInteractions() {
    const track = els.landingTrack;

    track.addEventListener(
      "scroll",
      () => {
        if (!state.isWheelAnimating) {
          state.targetScrollLeft = track.scrollLeft;
        }
      },
      { passive: true }
    );

    window.addEventListener(
      "wheel",
      (e) => {
        if (state.view !== "landing" || state.contactOpen) return;
        if (e.ctrlKey || e.metaKey) return;

        let dx = e.deltaX;
        let dy = e.deltaY;
        if (e.deltaMode === 1) {
          dx *= 16;
          dy *= 16;
        } else if (e.deltaMode === 2) {
          dx *= window.innerHeight;
          dy *= window.innerHeight;
        }

        if (Math.abs(dy) >= Math.abs(dx) && dy !== 0) {
          e.preventDefault();
          const max = maxTrackScroll();
          if (!state.isWheelAnimating) {
            state.targetScrollLeft = track.scrollLeft;
          }
          state.targetScrollLeft = Math.max(0, Math.min(max, state.targetScrollLeft + dy));
          if (!state.isWheelAnimating) {
            state.isWheelAnimating = true;
            state.rafId = window.requestAnimationFrame(stepWheelScroll);
          }
        }
      },
      { passive: false }
    );

    let dragging = false;
    let startX = 0;
    let startScrollLeft = 0;

    track.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      dragging = true;
      startX = e.clientX;
      startScrollLeft = track.scrollLeft;
      state.isWheelAnimating = false;
      if (state.rafId) {
        window.cancelAnimationFrame(state.rafId);
        state.rafId = null;
      }
      track.classList.add("is-dragging");
      track.setPointerCapture(e.pointerId);
    });

    track.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const walk = e.clientX - startX;
      track.scrollLeft = startScrollLeft - walk;
      state.targetScrollLeft = track.scrollLeft;
    });

    const endDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      track.classList.remove("is-dragging");
      if (track.hasPointerCapture(e.pointerId)) {
        track.releasePointerCapture(e.pointerId);
      }
    };

    track.addEventListener("pointerup", endDrag);
    track.addEventListener("pointercancel", endDrag);

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && state.contactOpen) {
        closeContact();
        return;
      }
      if (state.view !== "landing" || state.contactOpen) return;
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const tag = document.activeElement && document.activeElement.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      e.preventDefault();
      const step = Math.round(window.innerWidth * 0.45);
      const delta = e.key === "ArrowRight" ? step : -step;
      const max = maxTrackScroll();
      if (!state.isWheelAnimating) {
        state.targetScrollLeft = track.scrollLeft;
      }
      state.targetScrollLeft = Math.max(0, Math.min(max, state.targetScrollLeft + delta));
      if (!state.isWheelAnimating) {
        state.isWheelAnimating = true;
        state.rafId = window.requestAnimationFrame(stepWheelScroll);
      }
    });
  }

  /* ===========================
     TRABAJOS RENDER & SELECTION
     =========================== */

  function isVideoMedia(item) {
    if (!item) return false;
    if (item.mediaType === "video") return true;
    return /\.(mp4|webm|mov|m4v)(\?|$)/i.test(item.src || "");
  }

  function createVideoFigure(item) {
    const t = UI_STRINGS[state.lang] || UI_STRINGS.es;
    const figure = document.createElement("figure");
    figure.className = "work-figure work-figure-video";

    const video = document.createElement("video");
    video.src = item.src;
    video.autoplay = true;
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.playsInline = true;
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    video.preload = "metadata";
    if (item.width) video.width = item.width;
    if (item.height) video.height = item.height;
    if (item.alt) video.setAttribute("aria-label", item.alt);

    video.addEventListener("loadeddata", () => {
      video.play().catch(() => {});
    });

    const soundBtn = document.createElement("button");
    soundBtn.type = "button";
    soundBtn.className = "video-sound-btn";
    soundBtn.textContent = t.soundOn;
    soundBtn.setAttribute("aria-label", t.soundOn);
    soundBtn.addEventListener("click", () => {
      const curr = UI_STRINGS[state.lang] || UI_STRINGS.es;
      video.muted = !video.muted;
      const label = video.muted ? curr.soundOn : curr.soundOff;
      soundBtn.textContent = label;
      soundBtn.setAttribute("aria-label", label);
      if (!video.muted) {
        video.play().catch(() => {});
      }
    });

    figure.append(video, soundBtn);
    return figure;
  }

  function renderProjectImages(container, project) {
    const frag = document.createDocumentFragment();
    const images = Array.isArray(project.images) ? project.images : [];
    images.forEach((imgData, idx) => {
      if (isVideoMedia(imgData)) {
        frag.appendChild(createVideoFigure(imgData));
        return;
      }
      const figure = document.createElement("figure");
      figure.className = "work-figure";
      figure.appendChild(
        createPicture(imgData, {
          eager: idx < 2,
          highPriority: idx === 0,
        })
      );
      frag.appendChild(figure);
    });
    container.replaceChildren(frag);
  }

  function renderMobileAccordion(accordion, project) {
    const inner = document.createElement("div");
    inner.className = "work-accordion-inner";

    const desc = getText(project.description).trim();
    const projectUrl = normalizeUrl(project.url);
    if (desc) {
      const p = document.createElement("p");
      p.className = "work-accordion-desc";
      if (projectUrl) p.classList.add("has-link");
      p.textContent = desc;
      inner.appendChild(p);
    }
    if (projectUrl) {
      const linkWrap = document.createElement("div");
      linkWrap.className = "work-accordion-link-wrap";
      const a = document.createElement("a");
      a.className = "work-link";
      a.href = projectUrl;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = formatUrlLabel(project.url, project.urlLabel);
      linkWrap.appendChild(a);
      inner.appendChild(linkWrap);
    }
    const gal = document.createElement("div");
    gal.className = "work-accordion-gallery";
    renderProjectImages(gal, project);
    inner.appendChild(gal);

    accordion.replaceChildren(inner);
  }

  function renderWorksList(data) {
    const projects = Array.isArray(data.projects) ? data.projects : [];
    const frag = document.createDocumentFragment();

    projects.forEach((project) => {
      const item = document.createElement("div");
      item.className = "work-item";
      item.dataset.id = project.id;
      item.setAttribute("role", "listitem");

      const row = document.createElement("button");
      row.type = "button";
      row.className = "work-row";
      row.dataset.id = project.id;
      row.setAttribute("aria-expanded", "false");

      const colName = document.createElement("span");
      colName.className = "work-col-name";
      colName.textContent = project.name || "";

      const colType = document.createElement("span");
      colType.className = "work-col-type";
      colType.textContent = getText(project.type);

      const colYear = document.createElement("span");
      colYear.className = "work-col-year";
      colYear.textContent = project.year || "";

      row.append(colName, colType, colYear);
      row.addEventListener("click", () => {
        if (isMobile() && state.activeProjectId === project.id) {
          state.activeProjectId = null;
          syncWorksSelection(false);
          setHash("trabajos", true);
          trackPageView("trabajos", null);
        } else {
          const hadOpenOther = isMobile() && Boolean(state.activeProjectId && state.activeProjectId !== project.id);
          selectProject(project.id, true, { instantCloseOthers: hadOpenOther });
          if (isMobile()) {
            const targetTop = Math.max(0, Math.round(item.getBoundingClientRect().top + window.scrollY - 12));
            window.scrollTo({
              top: targetTop,
              behavior: hadOpenOther ? "auto" : "smooth",
            });
          }
        }
      });

      const accordion = document.createElement("div");
      accordion.className = "work-accordion";

      item.append(row, accordion);
      frag.appendChild(item);
    });

    els.worksList.replaceChildren(frag);
  }

  function syncWorksSelection(updateHash = false, { resetScroll = true, instantCloseOthers = false } = {}) {
    const projects = (state.data && state.data.projects) || [];
    const activeProject = projects.find((p) => p.id === state.activeProjectId) || null;
    const hasActive = Boolean(activeProject);

    els.worksList.classList.toggle("has-active", hasActive);

    const instantClosed = [];

    els.worksList.querySelectorAll(".work-item").forEach((item) => {
      const isMatch = hasActive && item.dataset.id === activeProject.id;
      const wasOpen = item.classList.contains("is-open");
      const accordion = item.querySelector(".work-accordion");

      if (accordion) {
        if (accordion._clearTimer) {
          window.clearTimeout(accordion._clearTimer);
          accordion._clearTimer = null;
        }
        if (isMatch && isMobile()) {
          if (!accordion.hasChildNodes() || accordion.dataset.projectId !== activeProject.id || !resetScroll) {
            renderMobileAccordion(accordion, activeProject);
            accordion.dataset.projectId = activeProject.id;
          }
          if (!wasOpen) {
            void accordion.offsetHeight;
          }
        } else if (accordion.hasChildNodes()) {
          if (isMobile() && !instantCloseOthers) {
            accordion._clearTimer = window.setTimeout(() => {
              if (!item.classList.contains("is-open")) {
                accordion.replaceChildren();
                delete accordion.dataset.projectId;
              }
              accordion._clearTimer = null;
            }, 380);
          } else {
            if (isMobile() && instantCloseOthers) {
              accordion.classList.add("no-transition");
              instantClosed.push(accordion);
            }
            accordion.replaceChildren();
            delete accordion.dataset.projectId;
          }
        }
      }

      item.classList.toggle("is-open", isMatch);

      const row = item.querySelector(".work-row");
      if (row) {
        row.classList.toggle("is-active", isMatch);
        row.setAttribute("aria-expanded", String(isMatch));
      }
    });

    if (instantClosed.length) {
      // Flush layout synchronously so scroll targets reflect final collapsed height
      void els.worksList.offsetHeight;
      instantClosed.forEach((acc) => acc.classList.remove("no-transition"));
    }

    if (activeProject) {
      els.wptName.textContent = activeProject.name || "";
      els.wptType.textContent = getText(activeProject.type);
      els.wptYear.textContent = activeProject.year || "";

      const desc = getText(activeProject.description).trim();
      const projectUrl = normalizeUrl(activeProject.url);
      if (desc) {
        els.workDescription.textContent = desc;
        els.workDescription.classList.toggle("has-link", Boolean(projectUrl));
        els.workDescription.hidden = false;
      } else {
        els.workDescription.textContent = "";
        els.workDescription.classList.remove("has-link");
        els.workDescription.hidden = true;
      }

      if (projectUrl) {
        els.workLink.href = projectUrl;
        els.workLink.textContent = formatUrlLabel(activeProject.url, activeProject.urlLabel);
        els.workLinkWrap.hidden = false;
      } else {
        els.workLink.removeAttribute("href");
        els.workLink.textContent = "";
        els.workLinkWrap.hidden = true;
      }

      renderProjectImages(els.worksGallery, activeProject);
      if (resetScroll) {
        els.worksGalleryCol.scrollTop = 0;
      }
      if (updateHash && state.view === "trabajos") {
        setHash(`trabajos/${activeProject.id}`, true);
        trackPageView("trabajos", activeProject.id);
      }
    } else {
      els.wptName.textContent = "";
      els.wptType.textContent = "";
      els.wptYear.textContent = "";
      els.workDescription.textContent = "";
      els.workDescription.classList.remove("has-link");
      els.workDescription.hidden = true;
      els.workLink.removeAttribute("href");
      els.workLink.textContent = "";
      els.workLinkWrap.hidden = true;
      els.worksGallery.replaceChildren();
    }
  }

  function selectProject(projectId, updateHash = false, opts = {}) {
    const projects = (state.data && state.data.projects) || [];
    if (!projects.length) return;
    const found = projects.find((p) => p.id === projectId) || projects[0];
    state.activeProjectId = found.id;
    syncWorksSelection(updateHash, opts);
  }

  /* ===========================
     INFO RENDER (4 SECTIONS, 2 COLUMNS)
     =========================== */

  function renderInfo(data) {
    const info = data.info || {};

    // Support new 4-section schema
    if (info.about || info.bio || info.methodology || info.services) {
      els.infoAboutTitle.textContent = getText(info.about && info.about.title) || "Info";
      els.infoAboutBody.textContent = getText(info.about && info.about.body);

      els.infoBioTitle.textContent = getText(info.bio && info.bio.title) || "Mercedes D’Angelo";
      els.infoBioBody.textContent = getText(info.bio && info.bio.body);

      els.infoMethTitle.textContent =
        getText(info.methodology && info.methodology.title) || (state.lang === "en" ? "Methodology" : "Metodología");
      els.infoMethBody.textContent = getText(info.methodology && info.methodology.body);

      els.infoServTitle.textContent =
        getText(info.services && info.services.title) || (state.lang === "en" ? "Services" : "Servicios");
      const rawItems = info.services && info.services.items;
      const listItems = Array.isArray(rawItems)
        ? rawItems
        : (rawItems && (rawItems[state.lang] || rawItems.es || rawItems.en)) || [];
      const frag = document.createDocumentFragment();
      listItems.forEach((text) => {
        const li = document.createElement("li");
        li.textContent = text;
        frag.appendChild(li);
      });
      els.infoServList.replaceChildren(frag);
    }
  }

  /* ===========================
     CV RENDER (14-COLUMN GRID, MATCHES INFO)
     =========================== */

  function appendInlineLinks(container, text, linkClass = "cv-inline-link") {
    const str = String(text || "");
    const re = /\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+)\)/gi;
    let lastIndex = 0;
    let match;
    while ((match = re.exec(str)) !== null) {
      if (match.index > lastIndex) {
        container.appendChild(document.createTextNode(str.slice(lastIndex, match.index)));
      }
      const a = document.createElement("a");
      a.className = linkClass;
      a.href = match[2];
      a.textContent = match[1];
      if (!/^mailto:/i.test(match[2])) {
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      }
      container.appendChild(a);
      lastIndex = re.lastIndex;
    }
    if (lastIndex < str.length) {
      container.appendChild(document.createTextNode(str.slice(lastIndex)));
    }
  }

  function appendSocialLinks(container, socialsText) {
    const str = String(socialsText || "");
    const re = /@([a-zA-Z0-9._]+)/g;
    let lastIndex = 0;
    let match;
    while ((match = re.exec(str)) !== null) {
      if (match.index > lastIndex) {
        container.appendChild(document.createTextNode(str.slice(lastIndex, match.index)));
      }
      const a = document.createElement("a");
      a.href = `https://www.instagram.com/${match[1]}/`;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = match[0];
      container.appendChild(a);
      lastIndex = re.lastIndex;
    }
    if (lastIndex < str.length) {
      container.appendChild(document.createTextNode(str.slice(lastIndex)));
    }
  }

  function renderCvSection(sec) {
    const article = document.createElement("article");
    article.className = "cv-block";

    const h2 = document.createElement("h2");
    h2.className = "cv-heading";
    h2.textContent = getText(sec.title);
    article.appendChild(h2);

    const list = document.createElement("div");
    list.className = "cv-list";

    (Array.isArray(sec.items) ? sec.items : []).forEach((item) => {
      const row = document.createElement("div");
      row.className = "cv-entry";

      const yr = document.createElement("div");
      yr.className = "cv-year";
      yr.textContent = getText(item.year);

      const txt = document.createElement("div");
      txt.className = "cv-entry-text";
      appendInlineLinks(txt, getText(item.text), "cv-inline-link");

      row.append(yr, txt);
      list.appendChild(row);
    });

    article.appendChild(list);
    return article;
  }

  function renderCv(data) {
    const cv = data.cv;
    const t = UI_STRINGS[state.lang] || UI_STRINGS.es;
    if (!cv) {
      els.cvZoneLeft.replaceChildren();
      els.cvZoneRight.replaceChildren();
      return;
    }

    const leftFrag = document.createDocumentFragment();
    const rightFrag = document.createDocumentFragment();

    // Profile & contact block at top of left column
    const h = cv.header || {};
    const p = cv.profile || {};
    const intro = document.createElement("article");
    intro.className = "cv-block";

    const heading = document.createElement("h2");
    heading.className = "cv-heading";
    heading.textContent = getText(p.title) || h.name || "Mercedes D’Angelo";
    intro.appendChild(heading);

    const meta = document.createElement("div");
    meta.className = "cv-meta";
    if (h.location) {
      const d = document.createElement("div");
      d.textContent = h.location;
      meta.appendChild(d);
    }
    if (h.birthdate) {
      const d = document.createElement("div");
      d.textContent = h.birthdate;
      meta.appendChild(d);
    }
    if (h.phone) {
      const d = document.createElement("div");
      d.textContent = `${t.phone}: ${h.phone}`;
      meta.appendChild(d);
    }
    if (h.email) {
      const d = document.createElement("div");
      d.textContent = `${t.mail}: `;
      const a = document.createElement("a");
      a.href = `mailto:${h.email}`;
      a.textContent = h.email;
      d.appendChild(a);
      meta.appendChild(d);
    }
    if (h.socials) {
      const d = document.createElement("div");
      d.textContent = `${t.socials}: `;
      appendSocialLinks(d, h.socials);
      meta.appendChild(d);
    }
    intro.appendChild(meta);

    const subtitle = getText(p.subtitle);
    if (subtitle) {
      const subEl = document.createElement("p");
      subEl.className = "cv-subtitle";
      subEl.textContent = subtitle;
      intro.appendChild(subEl);
    }

    const bio = getText(p.bio);
    if (bio) {
      const bioEl = document.createElement("p");
      bioEl.className = "cv-bio";
      bioEl.textContent = bio;
      intro.appendChild(bioEl);
    }

    const actions = document.createElement("div");
    actions.className = "cv-actions";
    const dlBtn = document.createElement("button");
    dlBtn.type = "button";
    dlBtn.id = "cvDownloadBtn";
    dlBtn.className = "cv-download-btn";
    dlBtn.textContent = `${t.downloadCv} ↓`;
    dlBtn.addEventListener("click", async () => {
      if (!window.PMCvPdf) return;
      dlBtn.disabled = true;
      dlBtn.textContent = t.generatingPdf;
      try {
        await window.PMCvPdf.download(state.data.cv, state.lang);
      } catch (err) {
        console.error("CV PDF error:", err);
      } finally {
        const curr = UI_STRINGS[state.lang] || UI_STRINGS.es;
        dlBtn.disabled = false;
        dlBtn.textContent = `${curr.downloadCv} ↓`;
      }
    });
    actions.appendChild(dlBtn);
    intro.appendChild(actions);

    leftFrag.appendChild(intro);

    (Array.isArray(cv.sections) ? cv.sections : []).forEach((sec) => {
      const block = renderCvSection(sec);
      if (sec.column === "right") {
        rightFrag.appendChild(block);
      } else {
        leftFrag.appendChild(block);
      }
    });

    els.cvZoneLeft.replaceChildren(leftFrag);
    els.cvZoneRight.replaceChildren(rightFrag);
  }

  /* ===========================
     LANGUAGE SWITCH
     =========================== */

  function toggleLanguage() {
    state.lang = state.lang === "es" ? "en" : "es";
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, state.lang);
    } catch {
      // Ignore storage errors
    }
    if (!state.data) return;

    applyMetaAndUiStrings(state.data);
    renderLandingAbout(state.data);
    renderWorksList(state.data);
    syncWorksSelection(false, { resetScroll: false });
    renderInfo(state.data);
    renderCv(state.data);
  }

  /* ===========================
     VIEW & CONTACT SWITCHING
     =========================== */

  function updateNavState() {
    const active = state.contactOpen ? "contacto" : state.view;
    const btns = [
      { el: els.navHome, key: "landing" },
      { el: els.navTrabajos, key: "trabajos" },
      { el: els.navInfo, key: "info" },
      { el: els.navCv, key: "cv" },
      { el: els.navContacto, key: "contacto" },
    ];

    btns.forEach(({ el, key }) => {
      const isAct = active === key;
      el.classList.toggle("is-active", isAct);
      el.classList.toggle("is-dim", !isAct);
    });

    els.navContacto.setAttribute("aria-expanded", String(state.contactOpen));
  }

  function openContact() {
    state.contactOpen = true;
    els.contactBackdrop.classList.add("is-open");
    els.contactBackdrop.setAttribute("aria-hidden", "false");
    els.contactDrawer.classList.add("is-open");
    els.contactDrawer.setAttribute("aria-hidden", "false");
    els.body.classList.add("contact-open");
    updateNavState();
    if (state.analyticsId && typeof window.gtag === "function") {
      window.gtag("event", "open_contact");
    }
  }

  function closeContact() {
    state.contactOpen = false;
    els.contactBackdrop.classList.remove("is-open");
    els.contactBackdrop.setAttribute("aria-hidden", "true");
    els.contactDrawer.classList.remove("is-open");
    els.contactDrawer.setAttribute("aria-hidden", "true");
    els.body.classList.remove("contact-open");
    updateNavState();
  }

  function switchView(viewName, { projectId = null, updateHash = true } = {}) {
    state.view = viewName;
    els.body.dataset.view = viewName;

    els.viewLanding.hidden = viewName !== "landing";
    els.viewTrabajos.hidden = viewName !== "trabajos";
    els.viewInfo.hidden = viewName !== "info";
    els.viewCv.hidden = viewName !== "cv";

    els.viewLanding.classList.toggle("is-active", viewName === "landing");
    els.viewTrabajos.classList.toggle("is-active", viewName === "trabajos");
    els.viewInfo.classList.toggle("is-active", viewName === "info");
    els.viewCv.classList.toggle("is-active", viewName === "cv");

    if (viewName === "trabajos") {
      if (isMobile()) {
        if (projectId) {
          selectProject(projectId, false);
        } else {
          state.activeProjectId = null;
          syncWorksSelection(false);
        }
        window.scrollTo(0, 0);
      } else {
        if (projectId || !state.activeProjectId) {
          selectProject(projectId, false);
        } else {
          syncWorksSelection(false);
        }
      }
      if (updateHash) {
        const hashVal = state.activeProjectId ? `trabajos/${state.activeProjectId}` : "trabajos";
        setHash(hashVal, false);
      }
      trackPageView("trabajos", state.activeProjectId);
    } else if (viewName === "info") {
      window.scrollTo(0, 0);
      if (updateHash) setHash("info", false);
      trackPageView("info");
    } else if (viewName === "cv") {
      window.scrollTo(0, 0);
      if (updateHash) setHash("cv", false);
      trackPageView("cv");
    } else {
      if (updateHash) setHash("", false);
      trackPageView("landing");
    }

    updateNavState();
  }

  function setupNavigation() {
    els.navHome.addEventListener("click", () => {
      closeContact();
      switchView("landing");
    });

    els.navTrabajos.addEventListener("click", () => {
      closeContact();
      switchView("trabajos", { projectId: isMobile() ? null : state.activeProjectId });
    });

    els.navInfo.addEventListener("click", () => {
      closeContact();
      switchView("info");
    });

    els.navCv.addEventListener("click", () => {
      closeContact();
      switchView("cv");
    });

    els.navContacto.addEventListener("click", () => {
      if (state.contactOpen) {
        closeContact();
      } else {
        openContact();
      }
    });

    els.navLang.addEventListener("click", toggleLanguage);

    els.contactBackdrop.addEventListener("click", closeContact);
    els.contactClose.addEventListener("click", closeContact);

    els.copyEmailBtn.addEventListener("click", async () => {
      const t = UI_STRINGS[state.lang] || UI_STRINGS.es;
      const email = els.contactEmail.textContent.trim();
      try {
        await navigator.clipboard.writeText(email);
        els.copyEmailBtn.textContent = t.copied;
      } catch {
        const ta = document.createElement("textarea");
        ta.value = email;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        els.copyEmailBtn.textContent = t.copied;
      }
      window.setTimeout(() => {
        const curr = UI_STRINGS[state.lang] || UI_STRINGS.es;
        els.copyEmailBtn.textContent = curr.copy;
      }, 1800);
    });

    window.addEventListener("hashchange", () => {
      const route = parseHash();
      switchView(route.view, { projectId: route.projectId, updateHash: false });
    });

    let lastMobile = isMobile();
    window.addEventListener("resize", () => {
      const nowMobile = isMobile();
      if (nowMobile !== lastMobile) {
        lastMobile = nowMobile;
        if (state.view === "trabajos") {
          if (!nowMobile && !state.activeProjectId) {
            selectProject(null, false);
          } else {
            syncWorksSelection(false, { resetScroll: false });
          }
        }
      }
    });
  }

  /* ===========================
     INIT
     =========================== */

  async function init() {
    setupNavigation();
    setupLandingInteractions();

    try {
      const data = await loadSiteData();
      state.data = data;

      initAnalytics(data.analytics);
      applyMetaAndUiStrings(data);
      renderLandingAbout(data);
      renderLandingGallery(data);
      renderWorksList(data);
      renderInfo(data);
      renderCv(data);

      const initial = parseHash();
      switchView(initial.view, { projectId: initial.projectId, updateHash: false });
    } catch (err) {
      console.error(err);
      const t = UI_STRINGS[state.lang] || UI_STRINGS.es;
      const msg = document.createElement("p");
      msg.className = "load-error";
      msg.textContent = t.loadError;
      els.viewLanding.appendChild(msg);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
