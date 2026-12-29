(() => {
  "use strict";

  const STORAGE_KEY = "pm_admin_github_config_v1";
  const SITE_JSON_PATH = "content/site.json";

  const DEFAULT_REPO = {
    owner: "mercedesdangelo",
    repo: "mercedesdangelo.ar",
    branch: "main",
  };

  const state = {
    config: { ...DEFAULT_REPO, token: "" },
    connected: false,
    data: null,
    selectedProjectIndex: -1,
    dirty: false,
    pendingUploads: new Map(),
    pendingDeletes: new Set(),
    objectUrls: [],
    sizeNotes: new Map(),
    gaAccessToken: null,
  };

  const els = {
    modeBadge: document.getElementById("modeBadge"),
    unsavedIndicator: document.getElementById("unsavedIndicator"),
    statusBar: document.getElementById("statusBar"),
    publishBtn: document.getElementById("publishBtn"),
    downloadJsonBtn: document.getElementById("downloadJsonBtn"),
    connectionDetails: document.getElementById("connectionDetails"),
    connectionStatusText: document.getElementById("connectionStatusText"),
    ghOwner: document.getElementById("ghOwner"),
    ghRepo: document.getElementById("ghRepo"),
    ghBranch: document.getElementById("ghBranch"),
    ghToken: document.getElementById("ghToken"),
    connectBtn: document.getElementById("connectBtn"),
    disconnectBtn: document.getElementById("disconnectBtn"),
    tabs: document.querySelectorAll(".tab"),
    tabPanels: document.querySelectorAll(".tab-panel"),
    countCovers: document.getElementById("countCovers"),
    countProjects: document.getElementById("countProjects"),
    coverDropZone: document.getElementById("coverDropZone"),
    coverFileInput: document.getElementById("coverFileInput"),
    coverGrid: document.getElementById("coverGrid"),
    addProjectBtn: document.getElementById("addProjectBtn"),
    projectList: document.getElementById("projectList"),
    projectEditor: document.getElementById("projectEditor"),
    projectEmptyState: document.getElementById("projectEmptyState"),
    editorTitle: document.getElementById("editorTitle"),
    deleteProjectBtn: document.getElementById("deleteProjectBtn"),
    projName: document.getElementById("projName"),
    projYear: document.getElementById("projYear"),
    projTypeEs: document.getElementById("projTypeEs"),
    projTypeEn: document.getElementById("projTypeEn"),
    projDescEs: document.getElementById("projDescEs"),
    projDescEn: document.getElementById("projDescEn"),
    projUrl: document.getElementById("projUrl"),
    projUrlLabel: document.getElementById("projUrlLabel"),
    projIdPreview: document.getElementById("projIdPreview"),
    projectDropZone: document.getElementById("projectDropZone"),
    projectFileInput: document.getElementById("projectFileInput"),
    projectImagesGrid: document.getElementById("projectImagesGrid"),
    siteTitle: document.getElementById("siteTitle"),
    siteBrandLabel: document.getElementById("siteBrandLabel"),
    siteDescEs: document.getElementById("siteDescEs"),
    siteDescEn: document.getElementById("siteDescEn"),
    landingAboutEs: document.getElementById("landingAboutEs"),
    landingAboutEn: document.getElementById("landingAboutEn"),
    infoAboutTitleEs: document.getElementById("infoAboutTitleEs"),
    infoAboutTitleEn: document.getElementById("infoAboutTitleEn"),
    infoAboutBodyEs: document.getElementById("infoAboutBodyEs"),
    infoAboutBodyEn: document.getElementById("infoAboutBodyEn"),
    infoBioTitleEs: document.getElementById("infoBioTitleEs"),
    infoBioTitleEn: document.getElementById("infoBioTitleEn"),
    infoBioBodyEs: document.getElementById("infoBioBodyEs"),
    infoBioBodyEn: document.getElementById("infoBioBodyEn"),
    infoMethTitleEs: document.getElementById("infoMethTitleEs"),
    infoMethTitleEn: document.getElementById("infoMethTitleEn"),
    infoMethBodyEs: document.getElementById("infoMethBodyEs"),
    infoMethBodyEn: document.getElementById("infoMethBodyEn"),
    infoServTitleEs: document.getElementById("infoServTitleEs"),
    infoServTitleEn: document.getElementById("infoServTitleEn"),
    infoServItemsEs: document.getElementById("infoServItemsEs"),
    infoServItemsEn: document.getElementById("infoServItemsEn"),
    contactEmailInput: document.getElementById("contactEmailInput"),
    contactIgHandleInput: document.getElementById("contactIgHandleInput"),
    contactIgUrlInput: document.getElementById("contactIgUrlInput"),
    contactIgHandle2Input: document.getElementById("contactIgHandle2Input"),
    contactIgUrl2Input: document.getElementById("contactIgUrl2Input"),
    contactNoteEs: document.getElementById("contactNoteEs"),
    contactNoteEn: document.getElementById("contactNoteEn"),
    openGaBtn: document.getElementById("openGaBtn"),
    gaDateRange: document.getElementById("gaDateRange"),
    gaConnectBtn: document.getElementById("gaConnectBtn"),
    gaRefreshBtn: document.getElementById("gaRefreshBtn"),
    gaReportStatus: document.getElementById("gaReportStatus"),
    gaSessions: document.getElementById("gaSessions"),
    gaUsers: document.getElementById("gaUsers"),
    gaPageViews: document.getElementById("gaPageViews"),
    gaCountriesBody: document.getElementById("gaCountriesBody"),
    gaPagesBody: document.getElementById("gaPagesBody"),
    gaMeasurementId: document.getElementById("gaMeasurementId"),
    gaPropertyId: document.getElementById("gaPropertyId"),
    gaOAuthClientId: document.getElementById("gaOAuthClientId"),
    gaDashboardUrl: document.getElementById("gaDashboardUrl"),
    downloadCvEsBtn: document.getElementById("downloadCvEsBtn"),
    downloadCvEnBtn: document.getElementById("downloadCvEnBtn"),
    cvName: document.getElementById("cvName"),
    cvLocation: document.getElementById("cvLocation"),
    cvBirthdate: document.getElementById("cvBirthdate"),
    cvPhone: document.getElementById("cvPhone"),
    cvEmail: document.getElementById("cvEmail"),
    cvSocials: document.getElementById("cvSocials"),
    cvProfileTitleEs: document.getElementById("cvProfileTitleEs"),
    cvProfileTitleEn: document.getElementById("cvProfileTitleEn"),
    cvProfileSubtitleEs: document.getElementById("cvProfileSubtitleEs"),
    cvProfileSubtitleEn: document.getElementById("cvProfileSubtitleEn"),
    cvProfileBioEs: document.getElementById("cvProfileBioEs"),
    cvProfileBioEn: document.getElementById("cvProfileBioEn"),
    cvSectionsContainer: document.getElementById("cvSectionsContainer"),
  };

  /* ===========================
     UI & LOCALIZATION HELPERS
     =========================== */

  function getLocalized(val, lang) {
    if (!val) return "";
    if (typeof val === "string") return lang === "es" ? val : "";
    if (typeof val === "object") return val[lang] || "";
    return String(val);
  }

  function ensureLocalized(parent, key) {
    if (!parent[key] || typeof parent[key] === "string") {
      const prev = typeof parent[key] === "string" ? parent[key] : "";
      parent[key] = { es: prev, en: "" };
    }
    return parent[key];
  }

  function ensureObj(parent, key) {
    if (!parent[key] || typeof parent[key] !== "object") {
      parent[key] = {};
    }
    return parent[key];
  }

  function splitLines(val) {
    return val
      .split(/\n/)
      .map((line) => line.replace(/^\s*[-•]\s*/, "").trim())
      .filter(Boolean);
  }

  function setStatus(msg, type = "info") {
    if (!msg) {
      els.statusBar.hidden = true;
      els.statusBar.textContent = "";
      return;
    }
    els.statusBar.textContent = msg;
    els.statusBar.className = `status-bar is-${type}`;
    els.statusBar.hidden = false;
  }

  function setDirty(flag) {
    state.dirty = flag;
    els.unsavedIndicator.hidden = !flag;
    updatePublishButton();
  }

  function updatePublishButton() {
    els.publishBtn.disabled = !(state.connected && state.dirty && state.data);
  }

  function updateModeBadge() {
    if (state.connected) {
      els.modeBadge.textContent = "Conectado a GitHub";
      els.modeBadge.className = "badge is-connected";
      els.connectionStatusText.textContent = `${state.config.owner}/${state.config.repo} (${state.config.branch})`;
    } else {
      els.modeBadge.textContent = "Modo local / Vista previa";
      els.modeBadge.className = "badge is-local";
      els.connectionStatusText.textContent = "Modo local / vista previa (sin token)";
    }
    updatePublishButton();
  }

  function slugify(str) {
    return (
      (str || "proyecto")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "proyecto"
    );
  }

  function uniqueId(base, existingIds) {
    const clean = slugify(base);
    if (!existingIds.includes(clean)) return clean;
    let i = 2;
    while (existingIds.includes(`${clean}-${i}`)) i += 1;
    return `${clean}-${i}`;
  }

  function formatKb(bytes) {
    if (bytes >= 1024 * 1024) {
      return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    }
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  function resolvePreviewUrl(src) {
    if (!src) return "";
    if (state.pendingUploads.has(src)) {
      return state.pendingUploads.get(src).previewUrl;
    }
    return `../${src}`;
  }

  /* ===========================
     CONFIG STORAGE
     =========================== */

  function loadConfig() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        state.config = {
          owner: (parsed.owner || DEFAULT_REPO.owner).trim(),
          repo: (parsed.repo || DEFAULT_REPO.repo).trim(),
          branch: (parsed.branch || DEFAULT_REPO.branch).trim() || DEFAULT_REPO.branch,
          token: (parsed.token || "").trim(),
        };
      }
    } catch {
      // Ignore invalid localStorage
    }
    els.ghOwner.value = state.config.owner;
    els.ghRepo.value = state.config.repo;
    els.ghBranch.value = state.config.branch;
    els.ghToken.value = state.config.token;
  }

  function saveConfig() {
    state.config = {
      owner: els.ghOwner.value.trim(),
      repo: els.ghRepo.value.trim(),
      branch: els.ghBranch.value.trim() || "main",
      token: els.ghToken.value.trim(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.config));
  }

  function clearConfig() {
    state.config = { ...DEFAULT_REPO, token: "" };
    state.connected = false;
    window.localStorage.removeItem(STORAGE_KEY);
    els.ghOwner.value = DEFAULT_REPO.owner;
    els.ghRepo.value = DEFAULT_REPO.repo;
    els.ghBranch.value = DEFAULT_REPO.branch;
    els.ghToken.value = "";
    updateModeBadge();
  }

  /* ===========================
     IMAGE OPTIMIZATION (CANVAS)
     =========================== */

  function canvasSupportsWebP() {
    const c = document.createElement("canvas");
    c.width = 1;
    c.height = 1;
    return c.toDataURL("image/webp").startsWith("data:image/webp");
  }

  const HAS_WEBP = canvasSupportsWebP();

  function loadImageFromFile(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error(`No se pudo leer la imagen ${file.name}`));
      };
      img.src = url;
    });
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const res = String(reader.result || "");
        resolve(res.split(",")[1] || "");
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  async function optimizeImageFile(file, { maxHeight = null, maxWidth = null, quality = 0.85 } = {}) {
    const img = await loadImageFromFile(file);
    let targetW = img.naturalWidth;
    let targetH = img.naturalHeight;

    if (maxHeight && targetH > maxHeight) {
      const ratio = maxHeight / targetH;
      targetH = maxHeight;
      targetW = Math.round(targetW * ratio);
    }
    if (maxWidth && targetW > maxWidth) {
      const ratio = maxWidth / targetW;
      targetW = maxWidth;
      targetH = Math.round(targetH * ratio);
    }

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const mimeType = HAS_WEBP ? "image/webp" : "image/jpeg";
    const ext = HAS_WEBP ? "webp" : "jpg";

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, mimeType, quality));
    if (!blob) throw new Error("Error al comprimir la imagen");

    const base64 = await blobToBase64(blob);
    const previewUrl = URL.createObjectURL(blob);
    state.objectUrls.push(previewUrl);

    return {
      width: targetW,
      height: targetH,
      origSize: file.size,
      optSize: blob.size,
      mimeType,
      ext,
      base64,
      previewUrl,
    };
  }

  /* ===========================
     GITHUB API
     =========================== */

  async function ghRequest(path, options = {}) {
    const { owner, repo, token } = state.config;
    const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}${path}`;
    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: options.accept || "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(options.headers || {}),
    };
    if (options.body && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }
    const res = await fetch(url, {
      method: options.method || "GET",
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
      cache: "no-store",
    });
    if (!res.ok) {
      let detail = "";
      try {
        const errJson = await res.json();
        detail = errJson.message || "";
      } catch {
        detail = await res.text();
      }
      throw new Error(`GitHub API (${res.status}): ${detail || res.statusText}`);
    }
    if (options.raw) return res.text();
    return res.json();
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  async function connectAndLoadFromGitHub({ silent = false } = {}) {
    saveConfig();
    const { owner, repo, branch, token } = state.config;
    if (!owner || !repo || !token) {
      setStatus("Completá usuario, repositorio y token de GitHub para conectarte.", "error");
      return false;
    }

    if (!silent) setStatus("Conectando con GitHub y cargando content/site.json…", "info");

    try {
      await ghRequest("");
      const rawText = await ghRequest(`/contents/${SITE_JSON_PATH}?ref=${encodeURIComponent(branch)}`, {
        accept: "application/vnd.github.raw+json",
        raw: true,
      });
      const parsed = JSON.parse(rawText);
      state.data = parsed;
      state.connected = true;
      state.pendingUploads.clear();
      state.pendingDeletes.clear();
      state.sizeNotes.clear();
      state.selectedProjectIndex = parsed.projects && parsed.projects.length ? 0 : -1;
      setDirty(false);
      updateModeBadge();
      renderAll();
      setStatus("Conectado a GitHub. Contenido cargado correctamente.", "success");
      els.connectionDetails.open = false;
      return true;
    } catch (err) {
      state.connected = false;
      updateModeBadge();
      setStatus(`No se pudo conectar: ${err.message}`, "error");
      return false;
    }
  }

  async function loadLocalSiteJson() {
    setStatus("Cargando vista previa local…", "info");
    try {
      const res = await fetch(`../${SITE_JSON_PATH}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      state.data = await res.json();
      state.selectedProjectIndex = state.data.projects && state.data.projects.length ? 0 : -1;
      setDirty(false);
      updateModeBadge();
      renderAll();
      setStatus("", "info");
    } catch (err) {
      setStatus(`No se pudo cargar ../${SITE_JSON_PATH}: ${err.message}`, "error");
    }
  }

  async function publishToGitHub() {
    if (!state.connected || !state.data) return;
    const { branch } = state.config;

    els.publishBtn.disabled = true;
    setStatus("Preparando commit en GitHub…", "info");

    try {
      const refData = await ghRequest(`/git/ref/heads/${encodeURIComponent(branch)}`);
      const latestCommitSha = refData.object.sha;

      const commitData = await ghRequest(`/git/commits/${latestCommitSha}`);
      const baseTreeSha = commitData.tree.sha;

      const treeEntries = [];
      const uploads = Array.from(state.pendingUploads.entries());
      for (let i = 0; i < uploads.length; i += 1) {
        const [path, upload] = uploads[i];
        setStatus(`Subiendo imagen ${i + 1} de ${uploads.length}…`, "info");
        const blob = await ghRequest("/git/blobs", {
          method: "POST",
          body: {
            content: upload.base64,
            encoding: "base64",
          },
        });
        treeEntries.push({
          path,
          mode: "100644",
          type: "blob",
          sha: blob.sha,
        });
      }

      setStatus("Guardando content/site.json…", "info");
      const jsonText = JSON.stringify(state.data, null, 2) + "\n";
      const jsonBlob = await ghRequest("/git/blobs", {
        method: "POST",
        body: {
          content: utf8ToBase64(jsonText),
          encoding: "base64",
        },
      });
      treeEntries.push({
        path: SITE_JSON_PATH,
        mode: "100644",
        type: "blob",
        sha: jsonBlob.sha,
      });

      for (const delPath of state.pendingDeletes) {
        if (!state.pendingUploads.has(delPath)) {
          treeEntries.push({
            path: delPath,
            mode: "100644",
            type: "blob",
            sha: null,
          });
        }
      }

      setStatus("Aplicando cambios en el repositorio…", "info");
      const newTree = await ghRequest("/git/trees", {
        method: "POST",
        body: {
          base_tree: baseTreeSha,
          tree: treeEntries,
        },
      });

      const commitMessage = `Actualizar contenido desde panel admin (${new Date().toISOString().slice(0, 10)})`;
      const newCommit = await ghRequest("/git/commits", {
        method: "POST",
        body: {
          message: commitMessage,
          tree: newTree.sha,
          parents: [latestCommitSha],
        },
      });

      await ghRequest(`/git/refs/heads/${encodeURIComponent(branch)}`, {
        method: "PATCH",
        body: {
          sha: newCommit.sha,
        },
      });

      state.pendingUploads.clear();
      state.pendingDeletes.clear();
      state.sizeNotes.clear();
      setDirty(false);
      renderAll();
      waitForLiveDeploy(jsonText);
    } catch (err) {
      setStatus(`Error al publicar cambios: ${err.message}`, "error");
      updatePublishButton();
    }
  }

  async function waitForLiveDeploy(expectedJsonText) {
    const isLocal = ["localhost", "127.0.0.1"].includes(window.location.hostname);
    if (isLocal) {
      setStatus(
        "Commit subido a GitHub. Tu sitio mercedesdangelo.ar se actualizará automáticamente en ~1 minuto.",
        "success"
      );
      return;
    }

    const expected = expectedJsonText.trim();
    const maxAttempts = 24; // ~2 min total
    setStatus("Commit subido a GitHub. Publicando en mercedesdangelo.ar (suele tardar ~45 seg)…", "info");

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      await new Promise((r) => window.setTimeout(r, 5000));
      try {
        const res = await fetch(`../${SITE_JSON_PATH}?v=${Date.now()}`, { cache: "no-store" });
        if (res.ok) {
          const liveText = (await res.text()).trim();
          if (liveText === expected) {
            setStatus("¡Listo! Tus cambios ya están online y visibles en mercedesdangelo.ar.", "success");
            return;
          }
        }
      } catch {
        // Ignore transient network hiccups during polling
      }
      setStatus(`Publicando en mercedesdangelo.ar… (${attempt * 5} seg)`, "info");
    }

    setStatus(
      "Commit guardado en GitHub correctamente. La actualización sigue propagándose — recargá mercedesdangelo.ar en unos minutos.",
      "success"
    );
  }

  function downloadSiteJson() {
    if (!state.data) return;
    const text = JSON.stringify(state.data, null, 2) + "\n";
    const blob = new Blob([text], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "site.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setStatus("Archivo site.json descargado.", "success");
  }

  /* ===========================
     DELETE TRACKING
     =========================== */

  function scheduleImageRemoval(imgObj) {
    if (!imgObj) return;
    [imgObj.src, imgObj.avif].filter(Boolean).forEach((p) => {
      if (state.pendingUploads.has(p)) {
        state.pendingUploads.delete(p);
      } else {
        state.pendingDeletes.add(p);
      }
    });
  }

  /* ===========================
     RENDER: PORTADAS
     =========================== */

  function renderCovers() {
    const covers = (state.data && state.data.covers) || [];
    els.countCovers.textContent = String(covers.length);

    const frag = document.createDocumentFragment();
    covers.forEach((cover, index) => {
      const card = document.createElement("div");
      card.className = "media-card";

      const thumbWrap = document.createElement("div");
      thumbWrap.className = "media-thumb-wrap";

      const img = document.createElement("img");
      img.src = resolvePreviewUrl(cover.src);
      img.alt = cover.alt || "";
      img.loading = "lazy";
      thumbWrap.appendChild(img);

      if (state.pendingUploads.has(cover.src)) {
        const badge = document.createElement("span");
        badge.className = "media-new-badge";
        badge.textContent = "Nueva";
        thumbWrap.appendChild(badge);
      }

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "media-remove-btn";
      removeBtn.title = "Eliminar portada";
      removeBtn.innerHTML = "&times;";
      removeBtn.addEventListener("click", () => {
        if (!window.confirm(`¿Eliminar "${cover.alt || cover.id}" de las portadas?`)) return;
        scheduleImageRemoval(cover);
        state.data.covers.splice(index, 1);
        setDirty(true);
        renderCovers();
      });
      thumbWrap.appendChild(removeBtn);

      const meta = document.createElement("div");
      meta.className = "media-meta";

      const altInput = document.createElement("input");
      altInput.type = "text";
      altInput.value = cover.alt || "";
      altInput.placeholder = "Texto alternativo";
      altInput.addEventListener("input", () => {
        cover.alt = altInput.value;
        setDirty(true);
      });
      meta.appendChild(altInput);

      const note = state.sizeNotes.get(cover.src);
      if (note) {
        const sizeEl = document.createElement("div");
        sizeEl.className = "media-size-note";
        sizeEl.textContent = note;
        meta.appendChild(sizeEl);
      }

      card.append(thumbWrap, meta);
      frag.appendChild(card);
    });

    els.coverGrid.replaceChildren(frag);
  }

  async function handleCoverUpload(fileList) {
    if (!state.data || !fileList.length) return;
    const files = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
    if (!files.length) return;

    setStatus(`Optimizando ${files.length} portada(s)…`, "info");

    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      try {
        const opt = await optimizeImageFile(file, { maxHeight: 1600, quality: 0.85 });
        const stamp = `${Date.now().toString(36)}-${i}`;
        const id = `portada-${stamp}`;
        const src = `assets/portadas/${id}.${opt.ext}`;

        state.pendingUploads.set(src, {
          base64: opt.base64,
          previewUrl: opt.previewUrl,
          mimeType: opt.mimeType,
        });
        state.sizeNotes.set(src, `${formatKb(opt.origSize)} → ${formatKb(opt.optSize)}`);
        state.data.covers.unshift({
          id,
          src,
          width: opt.width,
          height: opt.height,
          alt: file.name.replace(/\.[^.]+$/, ""),
        });
      } catch (err) {
        setStatus(`Error procesando ${file.name}: ${err.message}`, "error");
        return;
      }
    }

    setDirty(true);
    renderCovers();
    setStatus(`${files.length} portada(s) agregada(s) y optimizada(s). Recordá publicar los cambios.`, "success");
  }

  /* ===========================
     RENDER: TRABAJOS
     =========================== */

  function renderProjectList() {
    const projects = (state.data && state.data.projects) || [];
    els.countProjects.textContent = String(projects.length);

    const frag = document.createDocumentFragment();
    projects.forEach((proj, index) => {
      const item = document.createElement("div");
      item.className = "project-list-item";
      if (index === state.selectedProjectIndex) item.classList.add("is-selected");

      const info = document.createElement("div");
      info.className = "project-item-info";
      info.addEventListener("click", () => {
        state.selectedProjectIndex = index;
        renderProjectList();
        renderProjectEditor();
      });

      const title = document.createElement("div");
      title.className = "project-item-title";
      title.textContent = proj.name || "(Sin nombre)";

      const sub = document.createElement("div");
      sub.className = "project-item-sub";
      const imgCount = (proj.images || []).length;
      const typeEs = getLocalized(proj.type, "es") || "—";
      sub.textContent = `${typeEs} · ${proj.year || "—"} · ${imgCount} img`;

      info.append(title, sub);

      const controls = document.createElement("div");
      controls.className = "project-item-controls";

      const upBtn = document.createElement("button");
      upBtn.type = "button";
      upBtn.className = "btn btn-xs";
      upBtn.title = "Subir";
      upBtn.innerHTML = "&uarr;";
      upBtn.disabled = index === 0;
      upBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        [projects[index - 1], projects[index]] = [projects[index], projects[index - 1]];
        if (state.selectedProjectIndex === index) state.selectedProjectIndex = index - 1;
        else if (state.selectedProjectIndex === index - 1) state.selectedProjectIndex = index;
        setDirty(true);
        renderProjectList();
      });

      const downBtn = document.createElement("button");
      downBtn.type = "button";
      downBtn.className = "btn btn-xs";
      downBtn.title = "Bajar";
      downBtn.innerHTML = "&darr;";
      downBtn.disabled = index === projects.length - 1;
      downBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        [projects[index + 1], projects[index]] = [projects[index], projects[index + 1]];
        if (state.selectedProjectIndex === index) state.selectedProjectIndex = index + 1;
        else if (state.selectedProjectIndex === index + 1) state.selectedProjectIndex = index;
        setDirty(true);
        renderProjectList();
      });

      controls.append(upBtn, downBtn);
      item.append(info, controls);
      frag.appendChild(item);
    });

    els.projectList.replaceChildren(frag);
  }

  function isVideoMedia(item) {
    if (!item) return false;
    if (item.mediaType === "video") return true;
    return /\.(mp4|webm|mov|m4v)(\?|$)/i.test(item.src || "");
  }

  function isVideoFile(file) {
    if (!file) return false;
    if (file.type && file.type.startsWith("video/")) return true;
    return /\.(mp4|webm|mov|m4v)$/i.test(file.name || "");
  }

  function readVideoMetadata(file) {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const vid = document.createElement("video");
      vid.preload = "metadata";
      vid.muted = true;
      const done = (w, h) => {
        vid.removeAttribute("src");
        vid.load();
        resolve({ width: w || 0, height: h || 0, previewUrl: url });
      };
      vid.addEventListener("loadedmetadata", () => done(vid.videoWidth, vid.videoHeight), { once: true });
      vid.addEventListener("error", () => done(0, 0), { once: true });
      vid.src = url;
    });
  }

  async function prepareVideoFile(file) {
    const MAX_BYTES = 45 * 1024 * 1024;
    if (file.size > MAX_BYTES) {
      throw new Error(`El video "${file.name}" supera el límite de 45 MB (${formatKb(file.size)}). Comprimilo antes de subirlo.`);
    }
    const meta = await readVideoMetadata(file);
    state.objectUrls.push(meta.previewUrl);
    const base64 = await blobToBase64(file);
    const match = (file.name || "").match(/\.(mp4|webm|mov|m4v)$/i);
    const ext = match ? match[1].toLowerCase() : file.type === "video/webm" ? "webm" : "mp4";
    return {
      width: meta.width,
      height: meta.height,
      origSize: file.size,
      mimeType: file.type || `video/${ext}`,
      ext,
      base64,
      previewUrl: meta.previewUrl,
    };
  }

  function renderProjectImagesGrid(proj) {
    const images = proj.images || [];
    const frag = document.createDocumentFragment();

    images.forEach((imgData, idx) => {
      const isVid = isVideoMedia(imgData);
      const card = document.createElement("div");
      card.className = "media-card";

      const thumbWrap = document.createElement("div");
      thumbWrap.className = "media-thumb-wrap";

      if (isVid) {
        const video = document.createElement("video");
        video.src = resolvePreviewUrl(imgData.src);
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        video.autoplay = true;
        video.preload = "metadata";
        video.setAttribute("muted", "");
        video.setAttribute("playsinline", "");
        thumbWrap.appendChild(video);

        const typeBadge = document.createElement("span");
        typeBadge.className = "media-type-badge";
        typeBadge.textContent = "Video";
        thumbWrap.appendChild(typeBadge);
      } else {
        const img = document.createElement("img");
        img.src = resolvePreviewUrl(imgData.src);
        img.alt = imgData.alt || "";
        img.loading = "lazy";
        thumbWrap.appendChild(img);
      }

      if (state.pendingUploads.has(imgData.src)) {
        const badge = document.createElement("span");
        badge.className = "media-new-badge";
        badge.textContent = isVid ? "Nuevo" : "Nueva";
        thumbWrap.appendChild(badge);
      }

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "media-remove-btn";
      removeBtn.title = isVid ? "Eliminar video" : "Eliminar imagen";
      removeBtn.innerHTML = "&times;";
      removeBtn.addEventListener("click", () => {
        scheduleImageRemoval(imgData);
        proj.images.splice(idx, 1);
        setDirty(true);
        renderProjectList();
        renderProjectImagesGrid(proj);
      });
      thumbWrap.appendChild(removeBtn);

      const meta = document.createElement("div");
      meta.className = "media-meta";

      const actionsRow = document.createElement("div");
      actionsRow.className = "media-actions-row";

      const orderLabel = document.createElement("span");
      orderLabel.className = "media-size-note";
      const dims = imgData.width && imgData.height ? ` · ${imgData.width}×${imgData.height}` : "";
      orderLabel.textContent = `#${idx + 1}${dims}`;

      const arrows = document.createElement("div");
      arrows.style.display = "flex";
      arrows.style.gap = "3px";

      const leftBtn = document.createElement("button");
      leftBtn.type = "button";
      leftBtn.className = "btn btn-xs";
      leftBtn.title = "Mover antes";
      leftBtn.innerHTML = "&larr;";
      leftBtn.disabled = idx === 0;
      leftBtn.addEventListener("click", () => {
        [proj.images[idx - 1], proj.images[idx]] = [proj.images[idx], proj.images[idx - 1]];
        setDirty(true);
        renderProjectImagesGrid(proj);
      });

      const rightBtn = document.createElement("button");
      rightBtn.type = "button";
      rightBtn.className = "btn btn-xs";
      rightBtn.title = "Mover después";
      rightBtn.innerHTML = "&rarr;";
      rightBtn.disabled = idx === images.length - 1;
      rightBtn.addEventListener("click", () => {
        [proj.images[idx + 1], proj.images[idx]] = [proj.images[idx], proj.images[idx + 1]];
        setDirty(true);
        renderProjectImagesGrid(proj);
      });

      arrows.append(leftBtn, rightBtn);
      actionsRow.append(orderLabel, arrows);
      meta.appendChild(actionsRow);

      const note = state.sizeNotes.get(imgData.src);
      if (note) {
        const sizeEl = document.createElement("div");
        sizeEl.className = "media-size-note";
        sizeEl.textContent = note;
        meta.appendChild(sizeEl);
      }

      card.append(thumbWrap, meta);
      frag.appendChild(card);
    });

    els.projectImagesGrid.replaceChildren(frag);
  }

  function renderProjectEditor() {
    const projects = (state.data && state.data.projects) || [];
    const proj = projects[state.selectedProjectIndex];
    if (!proj) {
      els.projectEditor.hidden = true;
      els.projectEmptyState.hidden = false;
      return;
    }

    els.projectEditor.hidden = false;
    els.projectEmptyState.hidden = true;
    els.editorTitle.textContent = proj.name || "Nuevo proyecto";
    els.projName.value = proj.name || "";
    els.projYear.value = proj.year || "";
    els.projTypeEs.value = getLocalized(proj.type, "es");
    els.projTypeEn.value = getLocalized(proj.type, "en");
    els.projDescEs.value = getLocalized(proj.description, "es");
    els.projDescEn.value = getLocalized(proj.description, "en");
    els.projUrl.value = proj.url || "";
    els.projUrlLabel.value = proj.urlLabel || "";
    els.projIdPreview.textContent = `#trabajos/${proj.id}`;
    renderProjectImagesGrid(proj);
  }

  async function handleProjectImagesUpload(fileList) {
    const projects = (state.data && state.data.projects) || [];
    const proj = projects[state.selectedProjectIndex];
    if (!proj || !fileList.length) return;

    const files = Array.from(fileList).filter((f) => f.type.startsWith("image/") || isVideoFile(f));
    if (!files.length) return;

    setStatus(`Procesando ${files.length} archivo(s) para ${proj.name}…`, "info");
    if (!Array.isArray(proj.images)) proj.images = [];

    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      try {
        const stamp = `${Date.now().toString(36)}-${i}`;
        if (isVideoFile(file)) {
          setStatus(`Preparando video ${file.name} (${formatKb(file.size)})…`, "info");
          const vid = await prepareVideoFile(file);
          const src = `assets/proyectos/${proj.id}/${stamp}.${vid.ext}`;
          state.pendingUploads.set(src, {
            base64: vid.base64,
            previewUrl: vid.previewUrl,
            mimeType: vid.mimeType,
          });
          state.sizeNotes.set(src, `Video · ${formatKb(vid.origSize)}`);
          const entry = {
            mediaType: "video",
            src,
            alt: `${proj.name} — ${file.name.replace(/\.[^.]+$/, "")}`,
          };
          if (vid.width) entry.width = vid.width;
          if (vid.height) entry.height = vid.height;
          proj.images.push(entry);
        } else {
          // High quality for Retina project display (maxWidth 1800px, quality 0.90)
          const opt = await optimizeImageFile(file, { maxWidth: 1800, quality: 0.9 });
          const src = `assets/proyectos/${proj.id}/${stamp}.${opt.ext}`;

          state.pendingUploads.set(src, {
            base64: opt.base64,
            previewUrl: opt.previewUrl,
            mimeType: opt.mimeType,
          });
          state.sizeNotes.set(src, `${formatKb(opt.origSize)} → ${formatKb(opt.optSize)}`);
          proj.images.push({
            src,
            width: opt.width,
            height: opt.height,
            alt: `${proj.name} — ${file.name.replace(/\.[^.]+$/, "")}`,
          });
        }
      } catch (err) {
        setStatus(`Error procesando ${file.name}: ${err.message}`, "error");
        return;
      }
    }

    setDirty(true);
    renderProjectList();
    renderProjectImagesGrid(proj);
    setStatus(`${files.length} archivo(s) agregado(s) a ${proj.name}. Recordá publicar los cambios.`, "success");
  }

  /* ===========================
     RENDER: TEXTOS & CONTACTO
     =========================== */

  function renderTextos() {
    if (!state.data) return;
    const site = state.data.site || {};
    const landing = state.data.landing || {};
    const info = state.data.info || {};

    els.siteTitle.value = site.title || "";
    els.siteBrandLabel.value = site.brandLabel || "";
    els.siteDescEs.value = getLocalized(site.description, "es");
    els.siteDescEn.value = getLocalized(site.description, "en");

    els.landingAboutEs.value = getLocalized(landing.about, "es");
    els.landingAboutEn.value = getLocalized(landing.about, "en");

    const about = info.about || {};
    els.infoAboutTitleEs.value = getLocalized(about.title, "es") || "Info";
    els.infoAboutTitleEn.value = getLocalized(about.title, "en") || "Info";
    els.infoAboutBodyEs.value = getLocalized(about.body, "es");
    els.infoAboutBodyEn.value = getLocalized(about.body, "en");

    const bio = info.bio || {};
    els.infoBioTitleEs.value = getLocalized(bio.title, "es") || "Mercedes D’Angelo";
    els.infoBioTitleEn.value = getLocalized(bio.title, "en") || "Mercedes D’Angelo";
    els.infoBioBodyEs.value = getLocalized(bio.body, "es");
    els.infoBioBodyEn.value = getLocalized(bio.body, "en");

    const meth = info.methodology || {};
    els.infoMethTitleEs.value = getLocalized(meth.title, "es") || "Metodología";
    els.infoMethTitleEn.value = getLocalized(meth.title, "en") || "Methodology";
    els.infoMethBodyEs.value = getLocalized(meth.body, "es");
    els.infoMethBodyEn.value = getLocalized(meth.body, "en");

    const serv = info.services || {};
    els.infoServTitleEs.value = getLocalized(serv.title, "es") || "Servicios";
    els.infoServTitleEn.value = getLocalized(serv.title, "en") || "Services";
    const itemsEs = serv.items && Array.isArray(serv.items.es) ? serv.items.es : [];
    const itemsEn = serv.items && Array.isArray(serv.items.en) ? serv.items.en : [];
    els.infoServItemsEs.value = itemsEs.join("\n");
    els.infoServItemsEn.value = itemsEn.join("\n");
  }

  function renderContacto() {
    if (!state.data) return;
    const c = state.data.contact || {};
    const list =
      Array.isArray(c.instagrams) && c.instagrams.length
        ? c.instagrams
        : [{ handle: c.instagramHandle || "", url: c.instagramUrl || "" }];
    const ig1 = list[0] || {};
    const ig2 = list[1] || {};

    els.contactEmailInput.value = c.email || "";
    els.contactIgHandleInput.value = ig1.handle || "";
    els.contactIgUrlInput.value = ig1.url || "";
    els.contactIgHandle2Input.value = ig2.handle || "";
    els.contactIgUrl2Input.value = ig2.url || "";
    els.contactNoteEs.value = getLocalized(c.note, "es");
    els.contactNoteEn.value = getLocalized(c.note, "en");
  }

  /* ===========================
     RENDER: ANALÍTICAS (GA4)
     =========================== */

  function updateGaOpenLink() {
    const a = (state.data && state.data.analytics) || {};
    const customUrl = String(a.dashboardUrl || "").trim();
    const propId = String(a.propertyId || "").trim().replace(/[^0-9]/g, "");

    if (customUrl && customUrl !== "https://analytics.google.com/") {
      els.openGaBtn.href = customUrl;
    } else if (propId) {
      els.openGaBtn.href = `https://analytics.google.com/analytics/web/#/p${propId}/reports/intelligenthome`;
    } else {
      els.openGaBtn.href = "https://analytics.google.com/";
    }
  }

  function renderAnalyticsConfig() {
    if (!state.data) return;
    const a = state.data.analytics || {};
    els.gaMeasurementId.value = a.measurementId || "";
    els.gaPropertyId.value = a.propertyId || "";
    els.gaOAuthClientId.value = a.oauthClientId || "";
    els.gaDashboardUrl.value = a.dashboardUrl || "https://analytics.google.com/";
    updateGaOpenLink();
  }

  function setGaStatus(msg, isError = false) {
    els.gaReportStatus.textContent = msg;
    els.gaReportStatus.style.color = isError ? "var(--err-ink)" : "var(--muted)";
  }

  function formatNumber(n) {
    return Number(n || 0).toLocaleString("es-AR");
  }

  async function runGaReport(propertyId, body) {
    const url = `https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(propertyId)}:runReport`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${state.gaAccessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      let detail = "";
      try {
        const j = await res.json();
        detail = (j.error && j.error.message) || "";
      } catch {
        detail = await res.text();
      }
      const err = new Error(detail || `HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return res.json();
  }

  async function fetchGaSummary() {
    if (!state.data || !state.gaAccessToken) return;
    const a = state.data.analytics || {};
    const propId = String(a.propertyId || "").trim().replace(/^properties\//, "");
    if (!propId || !/^\d+$/.test(propId)) {
      setGaStatus("Ingresá un Property ID numérico válido (ej. 412345678) en la configuración de abajo.", true);
      return;
    }

    const startDate = els.gaDateRange.value || "30daysAgo";
    const dateRanges = [{ startDate, endDate: "today" }];
    setGaStatus("Cargando métricas de Google Analytics…");
    els.gaRefreshBtn.disabled = true;

    try {
      const [countriesRes, pagesRes] = await Promise.all([
        runGaReport(propId, {
          dateRanges,
          dimensions: [{ name: "country" }],
          metrics: [{ name: "sessions" }, { name: "totalUsers" }, { name: "screenPageViews" }],
          orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
          limit: 20,
        }),
        runGaReport(propId, {
          dateRanges,
          dimensions: [{ name: "pagePath" }],
          metrics: [{ name: "screenPageViews" }, { name: "sessions" }],
          orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }],
          limit: 10,
        }),
      ]);

      const cRows = countriesRes.rows || [];
      let totalSessions = 0;
      let totalUsers = 0;
      let totalPageViews = 0;

      const parsedCountries = cRows.map((row) => {
        const rawCountry = (row.dimensionValues && row.dimensionValues[0] && row.dimensionValues[0].value) || "(not set)";
        const country = rawCountry === "(not set)" ? "Sin identificar" : rawCountry;
        const sessions = Number((row.metricValues && row.metricValues[0] && row.metricValues[0].value) || 0);
        const users = Number((row.metricValues && row.metricValues[1] && row.metricValues[1].value) || 0);
        const views = Number((row.metricValues && row.metricValues[2] && row.metricValues[2].value) || 0);
        totalSessions += sessions;
        totalUsers += users;
        totalPageViews += views;
        return { country, sessions, users, views };
      });

      els.gaSessions.textContent = formatNumber(totalSessions);
      els.gaUsers.textContent = formatNumber(totalUsers);
      els.gaPageViews.textContent = formatNumber(totalPageViews);

      // Render countries table
      if (!parsedCountries.length) {
        els.gaCountriesBody.innerHTML = '<tr><td colspan="4" class="empty-cell">Sin datos todavía para este período.</td></tr>';
      } else {
        const frag = document.createDocumentFragment();
        parsedCountries.forEach((item) => {
          const pct = totalSessions > 0 ? Math.round((item.sessions / totalSessions) * 100) : 0;
          const tr = document.createElement("tr");

          const tdCountry = document.createElement("td");
          tdCountry.className = "country-name-cell";
          const nameSpan = document.createElement("div");
          nameSpan.textContent = item.country;
          const barTrack = document.createElement("div");
          barTrack.className = "country-bar-track";
          const barFill = document.createElement("div");
          barFill.className = "country-bar-fill";
          barFill.style.width = `${pct}%`;
          barTrack.appendChild(barFill);
          tdCountry.append(nameSpan, barTrack);

          const tdSessions = document.createElement("td");
          tdSessions.className = "num";
          tdSessions.textContent = formatNumber(item.sessions);

          const tdUsers = document.createElement("td");
          tdUsers.className = "num";
          tdUsers.textContent = formatNumber(item.users);

          const tdPct = document.createElement("td");
          tdPct.className = "num";
          tdPct.textContent = `${pct}%`;

          tr.append(tdCountry, tdSessions, tdUsers, tdPct);
          frag.appendChild(tr);
        });
        els.gaCountriesBody.replaceChildren(frag);
      }

      // Render top pages table
      const pRows = pagesRes.rows || [];
      if (!pRows.length) {
        els.gaPagesBody.innerHTML = '<tr><td colspan="2" class="empty-cell">Sin datos todavía para este período.</td></tr>';
      } else {
        const pFrag = document.createDocumentFragment();
        pRows.forEach((row) => {
          const path = (row.dimensionValues && row.dimensionValues[0] && row.dimensionValues[0].value) || "/";
          const views = Number((row.metricValues && row.metricValues[0] && row.metricValues[0].value) || 0);
          const tr = document.createElement("tr");
          const tdPath = document.createElement("td");
          const code = document.createElement("code");
          code.textContent = path;
          tdPath.appendChild(code);
          const tdViews = document.createElement("td");
          tdViews.className = "num";
          tdViews.textContent = formatNumber(views);
          tr.append(tdPath, tdViews);
          pFrag.appendChild(tr);
        });
        els.gaPagesBody.replaceChildren(pFrag);
      }

      els.gaRefreshBtn.hidden = false;
      setGaStatus(`Resumen actualizado (${new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" })}).`);
    } catch (err) {
      console.error("GA4 Data API error:", err.status, err.message, err);
      if (err.status === 401) {
        state.gaAccessToken = null;
        els.gaRefreshBtn.hidden = true;
        setGaStatus("La sesión de Google expiró. Volvé a hacer clic en «Conectar con Google y ver métricas».", true);
      } else if (err.status === 403) {
        const detail = err.message ? ` Detalle de Google: ${err.message}` : "";
        setGaStatus(
          `Sin permiso para leer esta propiedad. Verificá que la Google Analytics Data API esté habilitada en Cloud Console y que tu cuenta tenga acceso a esta propiedad.${detail}`,
          true
        );
      } else if (err.status === 404) {
        setGaStatus("No se encontró el Property ID indicado. Revisá el número en Google Analytics.", true);
      } else {
        setGaStatus(`Error al consultar Google Analytics: ${err.message}`, true);
      }
    } finally {
      els.gaRefreshBtn.disabled = false;
    }
  }

  function connectGoogleAnalytics() {
    const a = (state.data && state.data.analytics) || {};
    const clientId = String(a.oauthClientId || "").trim();
    const propId = String(a.propertyId || "").trim().replace(/^properties\//, "");

    if (!propId || !/^\d+$/.test(propId)) {
      setGaStatus("Primero completá tu Property ID numérico en la configuración de abajo.", true);
      els.gaPropertyId.focus();
      return;
    }
    if (!clientId) {
      setGaStatus("Primero completá tu Google OAuth Client ID en la configuración de abajo (ver guía paso a paso).", true);
      els.gaOAuthClientId.focus();
      return;
    }
    if (!window.google || !window.google.accounts || !window.google.accounts.oauth2) {
      setGaStatus("No se pudo cargar la librería de inicio de sesión de Google. Verificá tu conexión o desactivá bloqueadores.", true);
      return;
    }

    const tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: "https://www.googleapis.com/auth/analytics.readonly",
      callback: (resp) => {
        if (resp && resp.access_token) {
          const scope = String(resp.scope || "");
          if (scope && !scope.includes("analytics.readonly")) {
            state.gaAccessToken = null;
            els.gaRefreshBtn.hidden = true;
            setGaStatus(
              "Faltó tildar la casilla «Ver los datos de Google Analytics» en la ventana de Google. Volvé a hacer clic en «Conectar con Google y ver métricas» y marcá esa casilla antes de continuar.",
              true
            );
            return;
          }
          state.gaAccessToken = resp.access_token;
          fetchGaSummary();
        } else if (resp && resp.error) {
          setGaStatus(`Autorización cancelada o fallida (${resp.error}).`, true);
        }
      },
    });
    tokenClient.requestAccessToken({ prompt: "consent" });
  }

  /* ===========================
     RENDER: CV EDITOR
     =========================== */

  function ensureCv() {
    if (!state.data) return {};
    if (!state.data.cv || typeof state.data.cv !== "object") {
      state.data.cv = { header: {}, profile: {}, sections: [] };
    }
    if (!state.data.cv.header) state.data.cv.header = {};
    if (!state.data.cv.profile) state.data.cv.profile = {};
    if (!Array.isArray(state.data.cv.sections)) state.data.cv.sections = [];
    return state.data.cv;
  }

  function renderCvSections() {
    const cv = ensureCv();
    const frag = document.createDocumentFragment();

    cv.sections.forEach((sec) => {
      const card = document.createElement("div");
      card.className = "card cv-section-card";

      const header = document.createElement("div");
      header.className = "cv-section-header";

      const titleLabel = document.createElement("h3");
      titleLabel.textContent = getLocalized(sec.title, "es") || "Sección";

      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "btn btn-xs";
      addBtn.textContent = "+ Agregar ítem";
      addBtn.addEventListener("click", () => {
        if (!Array.isArray(sec.items)) sec.items = [];
        sec.items.unshift({
          year: { es: String(new Date().getFullYear()), en: String(new Date().getFullYear()) },
          text: { es: "", en: "" },
        });
        setDirty(true);
        renderCvSections();
      });

      header.append(titleLabel, addBtn);
      card.appendChild(header);

      const titleGrid = document.createElement("div");
      titleGrid.className = "form-grid-2";

      const tEsLabel = document.createElement("label");
      tEsLabel.className = "field";
      const tEsSpan = document.createElement("span");
      tEsSpan.textContent = "Título de la sección (ES)";
      const tEsInput = document.createElement("input");
      tEsInput.type = "text";
      tEsInput.value = getLocalized(sec.title, "es");
      tEsInput.addEventListener("input", () => {
        ensureLocalized(sec, "title").es = tEsInput.value;
        titleLabel.textContent = tEsInput.value || "Sección";
        setDirty(true);
      });
      tEsLabel.append(tEsSpan, tEsInput);

      const tEnLabel = document.createElement("label");
      tEnLabel.className = "field";
      const tEnSpan = document.createElement("span");
      tEnSpan.textContent = "Section title (EN)";
      const tEnInput = document.createElement("input");
      tEnInput.type = "text";
      tEnInput.value = getLocalized(sec.title, "en");
      tEnInput.addEventListener("input", () => {
        ensureLocalized(sec, "title").en = tEnInput.value;
        setDirty(true);
      });
      tEnLabel.append(tEnSpan, tEnInput);

      titleGrid.append(tEsLabel, tEnLabel);
      card.appendChild(titleGrid);

      const items = Array.isArray(sec.items) ? sec.items : [];
      items.forEach((item, idx) => {
        const box = document.createElement("div");
        box.className = "cv-entry-editor";

        const toolbar = document.createElement("div");
        toolbar.className = "cv-entry-toolbar";

        const idxLabel = document.createElement("span");
        idxLabel.className = "muted-text";
        idxLabel.textContent = `#${idx + 1}`;

        const controls = document.createElement("div");
        controls.className = "cv-entry-controls";

        const upBtn = document.createElement("button");
        upBtn.type = "button";
        upBtn.className = "btn btn-xs";
        upBtn.title = "Subir";
        upBtn.innerHTML = "&uarr;";
        upBtn.disabled = idx === 0;
        upBtn.addEventListener("click", () => {
          [items[idx - 1], items[idx]] = [items[idx], items[idx - 1]];
          setDirty(true);
          renderCvSections();
        });

        const downBtn = document.createElement("button");
        downBtn.type = "button";
        downBtn.className = "btn btn-xs";
        downBtn.title = "Bajar";
        downBtn.innerHTML = "&darr;";
        downBtn.disabled = idx === items.length - 1;
        downBtn.addEventListener("click", () => {
          [items[idx + 1], items[idx]] = [items[idx], items[idx + 1]];
          setDirty(true);
          renderCvSections();
        });

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "btn btn-danger-ghost btn-xs";
        delBtn.title = "Eliminar ítem";
        delBtn.innerHTML = "&times;";
        delBtn.addEventListener("click", () => {
          if (!window.confirm("¿Eliminar este ítem del CV?")) return;
          items.splice(idx, 1);
          setDirty(true);
          renderCvSections();
        });

        controls.append(upBtn, downBtn, delBtn);
        toolbar.append(idxLabel, controls);
        box.appendChild(toolbar);

        const yrGrid = document.createElement("div");
        yrGrid.className = "form-grid-2";

        const yEsLabel = document.createElement("label");
        yEsLabel.className = "field";
        const yEsSpan = document.createElement("span");
        yEsSpan.textContent = "Año / Período (ES)";
        const yEsInput = document.createElement("input");
        yEsInput.type = "text";
        yEsInput.value = getLocalized(item.year, "es");
        yEsInput.addEventListener("input", () => {
          ensureLocalized(item, "year").es = yEsInput.value;
          setDirty(true);
        });
        yEsLabel.append(yEsSpan, yEsInput);

        const yEnLabel = document.createElement("label");
        yEnLabel.className = "field";
        const yEnSpan = document.createElement("span");
        yEnSpan.textContent = "Year / Period (EN)";
        const yEnInput = document.createElement("input");
        yEnInput.type = "text";
        yEnInput.value = getLocalized(item.year, "en");
        yEnInput.addEventListener("input", () => {
          ensureLocalized(item, "year").en = yEnInput.value;
          setDirty(true);
        });
        yEnLabel.append(yEnSpan, yEnInput);

        yrGrid.append(yEsLabel, yEnLabel);
        box.appendChild(yrGrid);

        const txtGrid = document.createElement("div");
        txtGrid.className = "form-grid-2";

        const xEsLabel = document.createElement("label");
        xEsLabel.className = "field";
        const xEsSpan = document.createElement("span");
        xEsSpan.textContent = "Descripción (ES)";
        const xEsInput = document.createElement("textarea");
        xEsInput.rows = 3;
        xEsInput.value = getLocalized(item.text, "es");
        xEsInput.addEventListener("input", () => {
          ensureLocalized(item, "text").es = xEsInput.value;
          setDirty(true);
        });
        xEsLabel.append(xEsSpan, xEsInput);

        const xEnLabel = document.createElement("label");
        xEnLabel.className = "field";
        const xEnSpan = document.createElement("span");
        xEnSpan.textContent = "Description (EN)";
        const xEnInput = document.createElement("textarea");
        xEnInput.rows = 3;
        xEnInput.value = getLocalized(item.text, "en");
        xEnInput.addEventListener("input", () => {
          ensureLocalized(item, "text").en = xEnInput.value;
          setDirty(true);
        });
        xEnLabel.append(xEnSpan, xEnInput);

        txtGrid.append(xEsLabel, xEnLabel);
        box.appendChild(txtGrid);

        card.appendChild(box);
      });

      frag.appendChild(card);
    });

    els.cvSectionsContainer.replaceChildren(frag);
  }

  function renderCvEditor() {
    if (!state.data) return;
    const cv = ensureCv();
    const h = cv.header || {};
    const p = cv.profile || {};

    els.cvName.value = h.name || "";
    els.cvLocation.value = h.location || "";
    els.cvBirthdate.value = h.birthdate || "";
    els.cvPhone.value = h.phone || "";
    els.cvEmail.value = h.email || "";
    els.cvSocials.value = h.socials || "";

    els.cvProfileTitleEs.value = getLocalized(p.title, "es");
    els.cvProfileTitleEn.value = getLocalized(p.title, "en");
    els.cvProfileSubtitleEs.value = getLocalized(p.subtitle, "es");
    els.cvProfileSubtitleEn.value = getLocalized(p.subtitle, "en");
    els.cvProfileBioEs.value = getLocalized(p.bio, "es");
    els.cvProfileBioEn.value = getLocalized(p.bio, "en");

    renderCvSections();
  }

  async function triggerCvPdfDownload(lang, btn) {
    if (!state.data || !window.PMCvPdf) return;
    const origText = btn.textContent;
    btn.disabled = true;
    btn.textContent = "Generando PDF…";
    setStatus(`Generando CV en PDF (${lang.toUpperCase()})…`, "info");
    try {
      await window.PMCvPdf.download(state.data.cv, lang);
      setStatus(`PDF del CV (${lang.toUpperCase()}) generado correctamente.`, "success");
    } catch (err) {
      setStatus(`Error al generar el PDF: ${err.message}`, "error");
    } finally {
      btn.disabled = false;
      btn.textContent = origText;
    }
  }

  function renderAll() {
    if (!state.data) return;
    renderCovers();
    renderProjectList();
    renderProjectEditor();
    renderTextos();
    renderCvEditor();
    renderContacto();
    renderAnalyticsConfig();
  }

  /* ===========================
     DROP ZONE WIRING
     =========================== */

  function wireDropZone(zone, input, onFiles) {
    zone.addEventListener("click", () => input.click());
    zone.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        input.click();
      }
    });
    input.addEventListener("change", () => {
      if (input.files && input.files.length) {
        onFiles(input.files);
        input.value = "";
      }
    });
    zone.addEventListener("dragover", (e) => {
      e.preventDefault();
      zone.classList.add("is-dragover");
    });
    zone.addEventListener("dragleave", () => zone.classList.remove("is-dragover"));
    zone.addEventListener("drop", (e) => {
      e.preventDefault();
      zone.classList.remove("is-dragover");
      if (e.dataTransfer && e.dataTransfer.files.length) {
        onFiles(e.dataTransfer.files);
      }
    });
  }

  /* ===========================
     EVENTS & INIT
     =========================== */

  function bindEvents() {
    els.tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const key = tab.dataset.tab;
        els.tabs.forEach((t) => {
          const active = t.dataset.tab === key;
          t.classList.toggle("is-active", active);
          t.setAttribute("aria-selected", String(active));
        });
        els.tabPanels.forEach((panel) => {
          const active = panel.id === `tab-${key}`;
          panel.classList.toggle("is-active", active);
          panel.hidden = !active;
        });
      });
    });

    els.connectBtn.addEventListener("click", () => connectAndLoadFromGitHub());
    els.disconnectBtn.addEventListener("click", () => {
      clearConfig();
      setStatus("Token eliminado del navegador. Seguís en modo local / vista previa.", "info");
    });
    els.publishBtn.addEventListener("click", publishToGitHub);
    els.downloadJsonBtn.addEventListener("click", downloadSiteJson);

    wireDropZone(els.coverDropZone, els.coverFileInput, handleCoverUpload);

    els.addProjectBtn.addEventListener("click", () => {
      if (!state.data) return;
      if (!Array.isArray(state.data.projects)) state.data.projects = [];
      const existing = state.data.projects.map((p) => p.id);
      const id = uniqueId("nuevo-proyecto", existing);
      state.data.projects.unshift({
        id,
        name: "Nuevo proyecto",
        type: { es: "Identidad", en: "Identity" },
        year: String(new Date().getFullYear()),
        description: { es: "", en: "" },
        url: "",
        urlLabel: "",
        images: [],
      });
      state.selectedProjectIndex = 0;
      setDirty(true);
      renderProjectList();
      renderProjectEditor();
      els.projName.focus();
      els.projName.select();
    });

    els.deleteProjectBtn.addEventListener("click", () => {
      const projects = (state.data && state.data.projects) || [];
      const proj = projects[state.selectedProjectIndex];
      if (!proj) return;
      if (!window.confirm(`¿Eliminar el proyecto "${proj.name}" y todas sus imágenes?`)) return;
      (proj.images || []).forEach(scheduleImageRemoval);
      projects.splice(state.selectedProjectIndex, 1);
      state.selectedProjectIndex = projects.length ? Math.min(state.selectedProjectIndex, projects.length - 1) : -1;
      setDirty(true);
      renderProjectList();
      renderProjectEditor();
    });

    const getActiveProj = () => {
      const projects = (state.data && state.data.projects) || [];
      return projects[state.selectedProjectIndex] || null;
    };

    els.projName.addEventListener("input", () => {
      const proj = getActiveProj();
      if (!proj) return;
      proj.name = els.projName.value;
      els.editorTitle.textContent = proj.name || "Nuevo proyecto";
      setDirty(true);
      renderProjectList();
    });
    els.projYear.addEventListener("input", () => {
      const proj = getActiveProj();
      if (!proj) return;
      proj.year = els.projYear.value;
      setDirty(true);
      renderProjectList();
    });
    els.projTypeEs.addEventListener("input", () => {
      const proj = getActiveProj();
      if (!proj) return;
      ensureLocalized(proj, "type").es = els.projTypeEs.value;
      setDirty(true);
      renderProjectList();
    });
    els.projTypeEn.addEventListener("input", () => {
      const proj = getActiveProj();
      if (!proj) return;
      ensureLocalized(proj, "type").en = els.projTypeEn.value;
      setDirty(true);
    });
    els.projDescEs.addEventListener("input", () => {
      const proj = getActiveProj();
      if (!proj) return;
      ensureLocalized(proj, "description").es = els.projDescEs.value;
      setDirty(true);
    });
    els.projDescEn.addEventListener("input", () => {
      const proj = getActiveProj();
      if (!proj) return;
      ensureLocalized(proj, "description").en = els.projDescEn.value;
      setDirty(true);
    });
    els.projUrl.addEventListener("input", () => {
      const proj = getActiveProj();
      if (!proj) return;
      proj.url = els.projUrl.value.trim();
      setDirty(true);
    });
    els.projUrlLabel.addEventListener("input", () => {
      const proj = getActiveProj();
      if (!proj) return;
      proj.urlLabel = els.projUrlLabel.value.trim();
      setDirty(true);
    });

    wireDropZone(els.projectDropZone, els.projectFileInput, handleProjectImagesUpload);

    // Textos — Site meta
    els.siteTitle.addEventListener("input", () => {
      if (!state.data) return;
      ensureObj(state.data, "site").title = els.siteTitle.value;
      setDirty(true);
    });
    els.siteBrandLabel.addEventListener("input", () => {
      if (!state.data) return;
      ensureObj(state.data, "site").brandLabel = els.siteBrandLabel.value;
      setDirty(true);
    });
    els.siteDescEs.addEventListener("input", () => {
      if (!state.data) return;
      ensureLocalized(ensureObj(state.data, "site"), "description").es = els.siteDescEs.value;
      setDirty(true);
    });
    els.siteDescEn.addEventListener("input", () => {
      if (!state.data) return;
      ensureLocalized(ensureObj(state.data, "site"), "description").en = els.siteDescEn.value;
      setDirty(true);
    });

    // Textos — Landing about
    els.landingAboutEs.addEventListener("input", () => {
      if (!state.data) return;
      ensureLocalized(ensureObj(state.data, "landing"), "about").es = els.landingAboutEs.value;
      setDirty(true);
    });
    els.landingAboutEn.addEventListener("input", () => {
      if (!state.data) return;
      ensureLocalized(ensureObj(state.data, "landing"), "about").en = els.landingAboutEn.value;
      setDirty(true);
    });

    // Textos — Info 4 sections
    const bindInfoPair = (sectionKey, titleEl, bodyEl, lang) => {
      titleEl.addEventListener("input", () => {
        if (!state.data) return;
        const sec = ensureObj(ensureObj(state.data, "info"), sectionKey);
        ensureLocalized(sec, "title")[lang] = titleEl.value;
        setDirty(true);
      });
      bodyEl.addEventListener("input", () => {
        if (!state.data) return;
        const sec = ensureObj(ensureObj(state.data, "info"), sectionKey);
        ensureLocalized(sec, "body")[lang] = bodyEl.value;
        setDirty(true);
      });
    };

    bindInfoPair("about", els.infoAboutTitleEs, els.infoAboutBodyEs, "es");
    bindInfoPair("about", els.infoAboutTitleEn, els.infoAboutBodyEn, "en");
    bindInfoPair("bio", els.infoBioTitleEs, els.infoBioBodyEs, "es");
    bindInfoPair("bio", els.infoBioTitleEn, els.infoBioBodyEn, "en");
    bindInfoPair("methodology", els.infoMethTitleEs, els.infoMethBodyEs, "es");
    bindInfoPair("methodology", els.infoMethTitleEn, els.infoMethBodyEn, "en");

    els.infoServTitleEs.addEventListener("input", () => {
      if (!state.data) return;
      ensureLocalized(ensureObj(ensureObj(state.data, "info"), "services"), "title").es = els.infoServTitleEs.value;
      setDirty(true);
    });
    els.infoServTitleEn.addEventListener("input", () => {
      if (!state.data) return;
      ensureLocalized(ensureObj(ensureObj(state.data, "info"), "services"), "title").en = els.infoServTitleEn.value;
      setDirty(true);
    });
    els.infoServItemsEs.addEventListener("input", () => {
      if (!state.data) return;
      ensureObj(ensureObj(ensureObj(state.data, "info"), "services"), "items").es = splitLines(els.infoServItemsEs.value);
      setDirty(true);
    });
    els.infoServItemsEn.addEventListener("input", () => {
      if (!state.data) return;
      ensureObj(ensureObj(ensureObj(state.data, "info"), "services"), "items").en = splitLines(els.infoServItemsEn.value);
      setDirty(true);
    });

    // CV
    const bindCvHeader = (el, key) => {
      el.addEventListener("input", () => {
        if (!state.data) return;
        ensureCv().header[key] = el.value;
        setDirty(true);
      });
    };
    bindCvHeader(els.cvName, "name");
    bindCvHeader(els.cvLocation, "location");
    bindCvHeader(els.cvBirthdate, "birthdate");
    bindCvHeader(els.cvPhone, "phone");
    bindCvHeader(els.cvEmail, "email");
    bindCvHeader(els.cvSocials, "socials");

    const bindCvProfile = (el, key, lang) => {
      el.addEventListener("input", () => {
        if (!state.data) return;
        ensureLocalized(ensureCv().profile, key)[lang] = el.value;
        setDirty(true);
      });
    };
    bindCvProfile(els.cvProfileTitleEs, "title", "es");
    bindCvProfile(els.cvProfileTitleEn, "title", "en");
    bindCvProfile(els.cvProfileSubtitleEs, "subtitle", "es");
    bindCvProfile(els.cvProfileSubtitleEn, "subtitle", "en");
    bindCvProfile(els.cvProfileBioEs, "bio", "es");
    bindCvProfile(els.cvProfileBioEn, "bio", "en");

    els.downloadCvEsBtn.addEventListener("click", () => triggerCvPdfDownload("es", els.downloadCvEsBtn));
    els.downloadCvEnBtn.addEventListener("click", () => triggerCvPdfDownload("en", els.downloadCvEnBtn));

    // Contacto
    els.contactEmailInput.addEventListener("input", () => {
      if (!state.data) return;
      ensureObj(state.data, "contact").email = els.contactEmailInput.value.trim();
      setDirty(true);
    });
    const syncInstagrams = () => {
      if (!state.data) return;
      const c = ensureObj(state.data, "contact");
      const list = [];
      const h1 = els.contactIgHandleInput.value.trim();
      const u1 = els.contactIgUrlInput.value.trim();
      if (h1 || u1) list.push({ handle: h1, url: u1 });
      const h2 = els.contactIgHandle2Input.value.trim();
      const u2 = els.contactIgUrl2Input.value.trim();
      if (h2 || u2) list.push({ handle: h2, url: u2 });
      c.instagrams = list;
      c.instagramHandle = h1;
      c.instagramUrl = u1;
      setDirty(true);
    };

    els.contactIgHandleInput.addEventListener("input", syncInstagrams);
    els.contactIgUrlInput.addEventListener("input", syncInstagrams);
    els.contactIgHandle2Input.addEventListener("input", syncInstagrams);
    els.contactIgUrl2Input.addEventListener("input", syncInstagrams);
    els.contactNoteEs.addEventListener("input", () => {
      if (!state.data) return;
      ensureLocalized(ensureObj(state.data, "contact"), "note").es = els.contactNoteEs.value;
      setDirty(true);
    });
    els.contactNoteEn.addEventListener("input", () => {
      if (!state.data) return;
      ensureLocalized(ensureObj(state.data, "contact"), "note").en = els.contactNoteEn.value;
      setDirty(true);
    });

    // Analíticas (GA4)
    els.gaMeasurementId.addEventListener("input", () => {
      if (!state.data) return;
      ensureObj(state.data, "analytics").measurementId = els.gaMeasurementId.value.trim();
      setDirty(true);
    });
    els.gaPropertyId.addEventListener("input", () => {
      if (!state.data) return;
      ensureObj(state.data, "analytics").propertyId = els.gaPropertyId.value.trim();
      updateGaOpenLink();
      setDirty(true);
    });
    els.gaOAuthClientId.addEventListener("input", () => {
      if (!state.data) return;
      ensureObj(state.data, "analytics").oauthClientId = els.gaOAuthClientId.value.trim();
      setDirty(true);
    });
    els.gaDashboardUrl.addEventListener("input", () => {
      if (!state.data) return;
      ensureObj(state.data, "analytics").dashboardUrl = els.gaDashboardUrl.value.trim();
      updateGaOpenLink();
      setDirty(true);
    });
    els.gaConnectBtn.addEventListener("click", connectGoogleAnalytics);
    els.gaRefreshBtn.addEventListener("click", fetchGaSummary);
    els.gaDateRange.addEventListener("change", () => {
      if (state.gaAccessToken) fetchGaSummary();
    });

    window.addEventListener("beforeunload", (e) => {
      if (state.dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    });
  }

  async function init() {
    loadConfig();
    bindEvents();
    updateModeBadge();

    if (state.config.owner && state.config.repo && state.config.token) {
      const ok = await connectAndLoadFromGitHub({ silent: true });
      if (!ok) {
        await loadLocalSiteJson();
      }
    } else {
      await loadLocalSiteJson();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
