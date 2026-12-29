(() => {
  "use strict";

  const JSPDF_CDN = "https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js";
  let jsPdfPromise = null;

  function loadJsPdf() {
    if (window.jspdf && window.jspdf.jsPDF) {
      return Promise.resolve(window.jspdf.jsPDF);
    }
    if (jsPdfPromise) return jsPdfPromise;

    jsPdfPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = JSPDF_CDN;
      script.async = true;
      script.onload = () => {
        if (window.jspdf && window.jspdf.jsPDF) {
          resolve(window.jspdf.jsPDF);
        } else {
          reject(new Error("jsPDF no se inicializó correctamente"));
        }
      };
      script.onerror = () => {
        jsPdfPromise = null;
        reject(new Error("No se pudo cargar jsPDF desde CDN"));
      };
      document.head.appendChild(script);
    });

    return jsPdfPromise;
  }

  function getText(val, lang) {
    if (!val) return "";
    if (typeof val === "string") return val;
    if (typeof val === "object") return val[lang] || val.es || val.en || "";
    return String(val);
  }

  function stripMarkdownLinks(str) {
    return String(str || "").replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1");
  }

  // Normalize typographic characters unsupported by PDF Helvetica WinAnsiEncoding
  function sanitizeWinAnsi(str) {
    return stripMarkdownLinks(str)
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/\u2013/g, "-")
      .replace(/\u2014/g, "-")
      .replace(/\u2026/g, "...")
      .replace(/\u00A0/g, " ")
      .replace(/\r/g, "");
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function openPrintFallback(cvData, lang) {
    const h = cvData.header || {};
    const p = cvData.profile || {};
    const sections = Array.isArray(cvData.sections) ? cvData.sections : [];

    const win = window.open("", "_blank", "width=850,height=1000");
    if (!win) {
      window.print();
      return;
    }

    const sectionsHtml = sections
      .map((sec) => {
        const title = escapeHtml(getText(sec.title, lang).toUpperCase());
        const itemsHtml = (Array.isArray(sec.items) ? sec.items : [])
          .map((item) => {
            const yr = escapeHtml(getText(item.year, lang));
            const txt = escapeHtml(getText(item.text, lang));
            return `<div class="entry"><span class="yr">${yr}</span><span class="txt">${txt}</span></div>`;
          })
          .join("");
        return `<section><h2>${title}</h2>${itemsHtml}</section>`;
      })
      .join("");

    win.document.write(`<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtml(h.name || "Mercedes D'Angelo")} — CV</title>
  <style>
    @page { size: A4; margin: 18mm 20mm; }
    body { font-family: Arial, Helvetica, sans-serif; color: #000; font-size: 9.5pt; line-height: 1.42; margin: 0; }
    .meta { margin-bottom: 18px; }
    .meta div { margin-bottom: 2px; }
    h1 { font-size: 10pt; font-weight: 700; text-transform: uppercase; margin: 0 0 6px 0; }
    .subtitle { font-style: italic; margin: 0 0 8px 0; }
    .bio { margin: 0 0 18px 0; }
    section { margin-bottom: 16px; }
    h2 { font-size: 9.5pt; font-weight: 700; text-transform: uppercase; margin: 0 0 6px 0; break-after: avoid; }
    .entry { display: grid; grid-template-columns: 78px 1fr; gap: 10px; margin-bottom: 5px; break-inside: avoid; }
    .yr { font-weight: 700; }
  </style>
</head>
<body>
  <div class="meta">
    <div>${escapeHtml(h.name || "")}</div>
    <div>${escapeHtml(h.location || "")}</div>
    <div>${escapeHtml(h.birthdate || "")}</div>
    <div>${lang === "en" ? "Phone" : "Teléfono"}: ${escapeHtml(h.phone || "")}</div>
    <div>${lang === "en" ? "Email" : "Mail"}: ${escapeHtml(h.email || "")}</div>
    <div>${lang === "en" ? "Socials" : "RRSS"}: ${escapeHtml(h.socials || "")}</div>
  </div>
  <h1>${escapeHtml(getText(p.title, lang))}</h1>
  <p class="subtitle">${escapeHtml(getText(p.subtitle, lang))}</p>
  <p class="bio">${escapeHtml(getText(p.bio, lang))}</p>
  ${sectionsHtml}
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`);
    win.document.close();
  }

  async function download(cvData, lang = "es") {
    if (!cvData || typeof cvData !== "object") {
      throw new Error("No hay datos de CV para exportar.");
    }

    let jsPDF;
    try {
      jsPDF = await loadJsPdf();
    } catch {
      openPrintFallback(cvData, lang);
      return { method: "print" };
    }

    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const pageW = 210;
    const pageH = 297;
    const marginX = 20;
    const marginTop = 20;
    const marginBottom = 18;
    const contentW = pageW - marginX * 2;
    const yearColW = 24;
    const textX = marginX + yearColW + 3;
    const textW = contentW - yearColW - 3;

    let y = marginTop;

    const ensureSpace = (neededMm) => {
      if (y + neededMm > pageH - marginBottom) {
        doc.addPage();
        y = marginTop;
      }
    };

    const h = cvData.header || {};
    const p = cvData.profile || {};
    const isEn = lang === "en";

    // Contact header
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(0, 0, 0);

    const headerLines = [
      h.name ? sanitizeWinAnsi(h.name) : "",
      h.location ? sanitizeWinAnsi(h.location) : "",
      h.birthdate ? sanitizeWinAnsi(h.birthdate) : "",
      h.phone ? `${isEn ? "Phone" : "Teléfono"}: ${sanitizeWinAnsi(h.phone)}` : "",
    ].filter(Boolean);

    headerLines.forEach((line) => {
      doc.text(line, marginX, y);
      y += 4.4;
    });

    if (h.email) {
      const label = `${isEn ? "Email" : "Mail"}: `;
      doc.text(label, marginX, y);
      const labelW = doc.getTextWidth(label);
      const emailClean = sanitizeWinAnsi(h.email);
      doc.textWithLink(emailClean, marginX + labelW, y, { url: `mailto:${h.email}` });
      y += 4.4;
    }

    if (h.socials) {
      const label = `${isEn ? "Socials" : "RRSS"}: `;
      let curX = marginX;
      doc.text(label, curX, y);
      curX += doc.getTextWidth(label);
      const raw = String(h.socials);
      const re = /@([a-zA-Z0-9._]+)/g;
      let last = 0;
      let m;
      while ((m = re.exec(raw)) !== null) {
        if (m.index > last) {
          const seg = sanitizeWinAnsi(raw.slice(last, m.index));
          doc.text(seg, curX, y);
          curX += doc.getTextWidth(seg);
        }
        const handle = sanitizeWinAnsi(m[0]);
        doc.textWithLink(handle, curX, y, { url: `https://www.instagram.com/${m[1]}/` });
        curX += doc.getTextWidth(handle);
        last = re.lastIndex;
      }
      if (last < raw.length) {
        doc.text(sanitizeWinAnsi(raw.slice(last)), curX, y);
      }
      y += 4.4;
    }

    y += 5;

    // Profile title, subtitle, bio
    const profTitle = sanitizeWinAnsi(getText(p.title, lang)).toUpperCase();
    if (profTitle) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text(profTitle, marginX, y);
      y += 6;
    }

    const subtitle = sanitizeWinAnsi(getText(p.subtitle, lang));
    if (subtitle) {
      doc.setFont("helvetica", "italic");
      doc.setFontSize(9.5);
      doc.text(subtitle, marginX, y);
      y += 6;
    }

    const bio = sanitizeWinAnsi(getText(p.bio, lang));
    if (bio) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      const bioLines = doc.splitTextToSize(bio, contentW);
      ensureSpace(bioLines.length * 4.3 + 4);
      doc.text(bioLines, marginX, y);
      y += bioLines.length * 4.3 + 6;
    }

    // Sections
    const sections = Array.isArray(cvData.sections) ? cvData.sections : [];
    sections.forEach((sec) => {
      const title = sanitizeWinAnsi(getText(sec.title, lang)).toUpperCase();
      const items = Array.isArray(sec.items) ? sec.items : [];
      if (!title && !items.length) return;

      // Ensure heading + first item start together on the same page
      ensureSpace(18);

      if (title) {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(0, 0, 0);
        doc.text(title, marginX, y);
        y += 5.5;
      }

      items.forEach((item) => {
        const yr = sanitizeWinAnsi(getText(item.year, lang));
        const txt = sanitizeWinAnsi(getText(item.text, lang));
        if (!yr && !txt) return;

        doc.setFont("helvetica", "normal");
        doc.setFontSize(9.2);
        const bodyLines = txt ? doc.splitTextToSize(txt, textW) : [];

        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        const yrLines = yr ? doc.splitTextToSize(yr, yearColW) : [];

        const lineCount = Math.max(bodyLines.length, yrLines.length, 1);
        const blockH = lineCount * 4.05 + 2.2;

        ensureSpace(blockH);

        if (yrLines.length) {
          doc.setFont("helvetica", "bold");
          doc.setFontSize(9);
          doc.setTextColor(0, 0, 0);
          doc.text(yrLines, marginX, y);
        }

        if (bodyLines.length) {
          doc.setFont("helvetica", "normal");
          doc.setFontSize(9.2);
          doc.setTextColor(0, 0, 0);
          doc.text(bodyLines, textX, y);
        }

        y += blockH;
      });

      y += 4.5;
    });

    const filename = isEn ? "Mercedes_DAngelo_CV_EN.pdf" : "Mercedes_DAngelo_CV_ES.pdf";
    doc.save(filename);
    return { method: "jspdf", filename };
  }

  window.PMCvPdf = { download };
})();
