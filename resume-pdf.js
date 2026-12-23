// resume-pdf.js - the PocketResume Professional PDF layout.
// Shared by the side panel and the Settings page (Download PDF).
(function () {
    "use strict";

    function buildProfessionalPdf(data) {
      const { jsPDF } = window.jspdf;

      // Blue accent matching the reference resume
      const HEADER_COLOR = '#1A5DC0';
      const HEADER_RGB = [26, 93, 192];

      // Progressive configs: default → tightest (for auto-fit loop)
      const configs = [
        { margin: 40, nameSize: 14, subtitleSize: 11, contactSize: 10, headerSize: 12, bodySize: 11, lineHeight: 1.3, sectionTopGap: 8, sectionBottomGap: 14, bulletBottom: 2, jobBottom: 4, startY: 45, bulletIndent: 12 },
        { margin: 38, nameSize: 14, subtitleSize: 10.5, contactSize: 9.5, headerSize: 11.5, bodySize: 10.5, lineHeight: 1.2, sectionTopGap: 6, sectionBottomGap: 12, bulletBottom: 1.5, jobBottom: 3, startY: 42, bulletIndent: 11 },
        { margin: 36, nameSize: 13, subtitleSize: 10, contactSize: 9, headerSize: 11, bodySize: 10, lineHeight: 1.15, sectionTopGap: 4, sectionBottomGap: 10, bulletBottom: 1, jobBottom: 2, startY: 40, bulletIndent: 10 },
        { margin: 32, nameSize: 13, subtitleSize: 9.5, contactSize: 9, headerSize: 10.5, bodySize: 9.5, lineHeight: 1.1, sectionTopGap: 3, sectionBottomGap: 8, bulletBottom: 0.5, jobBottom: 1.5, startY: 38, bulletIndent: 10 },
      ];

      // --- Sanitise text for standard PDF fonts ---
      function sanitize(text) {
        if (!text) return '';
        return text.replace(/[^\x00-\x7F]/g, (char) => {
          if (char === '\u2018' || char === '\u2019') return "'";
          if (char === '\u201C' || char === '\u201D') return '"';
          if (char === '\u2013' || char === '\u2014') return '-';
          if (char === '\u2022') return '';
          return ' ';
        }).trim();
      }

      // --- Core renderer (driven by cfg) ---
      function renderResume(doc, cfg) {
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const contentWidth = pageWidth - cfg.margin * 2;
        const emphasisApi = window.PocketResumeEmphasis || null;
        const emphasisActive = Array.isArray(data.emphasis);
        const emphasisTerms = emphasisActive && emphasisApi
          ? data.emphasis.map(sanitize).filter(Boolean)
          : [];
        const useEmphasis = !!emphasisApi && emphasisActive;
        let y = cfg.startY;

        // --- Helpers ---
        function checkPageBreak(h) {
          if (y + h > pageHeight - cfg.margin) { doc.addPage(); y = cfg.startY; }
        }

        function addText(text, fontSize, fontStyle, options) {
          if (!text) return;
          options = options || {};
          const align = options.align || 'left';
          const color = options.color || '#000000';
          const maxWidth = options.maxWidth || contentWidth;
          const bottomSpacing = options.bottomSpacing || 0;

          const clean = sanitize(text);
          if (!clean) return;
          const useRich = options.emphasis && useEmphasis;
          const lines = useRich
            ? emphasisApi.layout(doc, clean, { terms: emphasisTerms, fontSize, maxWidth, fontStyle, metrics: true })
            : (() => {
                doc.setFontSize(fontSize);
                doc.setFont('helvetica', fontStyle);
                doc.setTextColor(color);
                return doc.splitTextToSize(clean, maxWidth);
              })();
          const height = lines.length * fontSize * cfg.lineHeight;
          checkPageBreak(height);

          if (useRich) {
            emphasisApi.drawLines(doc, lines, cfg.margin, y, { fontSize, lineHeight: cfg.lineHeight, fontStyle, color });
          } else if (align === 'center') doc.text(lines, pageWidth / 2, y, { align: 'center' });
          else if (align === 'right') doc.text(lines, pageWidth - cfg.margin, y, { align: 'right' });
          else doc.text(lines, cfg.margin, y);

          y += height + bottomSpacing;
        }

        function addSectionHeader(title) {
          checkPageBreak(25);
          y += cfg.sectionTopGap;

          doc.setFontSize(cfg.headerSize);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(HEADER_COLOR);
          doc.text(title.toUpperCase(), cfg.margin, y);

          y += 5;
          doc.setLineWidth(0.75);
          doc.setDrawColor(HEADER_RGB[0], HEADER_RGB[1], HEADER_RGB[2]);
          doc.line(cfg.margin, y, pageWidth - cfg.margin, y);

          y += cfg.sectionBottomGap;
        }

        function addBullet(text) {
          const clean = sanitize(text);
          if (!clean) return;
          const maxWidth = contentWidth - cfg.bulletIndent;
          let lines;
          if (useEmphasis) {
            lines = emphasisApi.layout(doc, clean, { terms: emphasisTerms, fontSize: cfg.bodySize, maxWidth, metrics: true });
          } else {
            doc.setFontSize(cfg.bodySize);
            doc.setFont('helvetica', 'normal');
            lines = doc.splitTextToSize(clean, maxWidth);
          }
          const height = lines.length * cfg.bodySize * cfg.lineHeight;
          checkPageBreak(height);

          doc.setFillColor(0, 0, 0);
          doc.circle(cfg.margin + 3, y - cfg.bodySize / 3, 1.5, 'F');
          if (useEmphasis) {
            emphasisApi.drawLines(doc, lines, cfg.margin + cfg.bulletIndent, y, {
              fontSize: cfg.bodySize,
              lineHeight: cfg.lineHeight,
              fontStyle: 'normal',
              color: '#000000'
            });
          } else {
            doc.setFontSize(cfg.bodySize);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor('#000000');
            doc.text(lines, cfg.margin + cfg.bulletIndent, y);
          }
          y += height + cfg.bulletBottom;
        }

        // Inline list with bullet-dot separators (skills / certifications)
        function addInlineList(items) {
          const fs = cfg.bodySize;
          doc.setFontSize(fs);
          doc.setFont('helvetica', 'normal');
          doc.setTextColor('#000000');

          const h = fs * cfg.lineHeight;
          const bRadius = 1.5;
          const bGap = 4;
          const sanitized = items.map(s => sanitize(s)).filter(Boolean);
          let cx = cfg.margin;
          checkPageBreak(h);

          sanitized.forEach((text, i) => {
            doc.setFontSize(fs);
            doc.setFont('helvetica', 'normal');
            const tw = doc.getTextWidth(text);

            if (cx > cfg.margin && cx + tw > pageWidth - cfg.margin) { cx = cfg.margin; y += h; checkPageBreak(h); }

            if (tw > contentWidth) {
              const wrapped = doc.splitTextToSize(text, contentWidth);
              wrapped.forEach((line, li) => {
                checkPageBreak(h); doc.text(line, cfg.margin, y);
                if (li < wrapped.length - 1) { y += h; cx = cfg.margin; } else { cx = cfg.margin + doc.getTextWidth(line); }
              });
            } else {
              doc.text(text, cx, y); cx += tw;
            }

            if (i < sanitized.length - 1) {
              const totalBW = bGap + bRadius * 2 + bGap;
              if (cx + totalBW > pageWidth - cfg.margin) { cx = cfg.margin; y += h; checkPageBreak(h); }
              cx += bGap;
              doc.setFillColor(0, 0, 0);
              doc.circle(cx + bRadius, y - fs / 3, bRadius, 'F');
              cx += bRadius * 2 + bGap;
            }
          });

          y += h + cfg.sectionTopGap;
        }

        // Entry header row: "Bold Primary  |  Italic Secondary"  ...  Period (right)
        function addEntryHeader(primary, secondary, period) {
          doc.setFontSize(cfg.bodySize);
          doc.setTextColor('#000000');

          const cleanPeriod = sanitize(period);
          const cleanPrimary = sanitize(primary);
          const cleanSecondary = sanitize(secondary);

          // Period (right)
          doc.setFont('helvetica', 'normal');
          const periodWidth = cleanPeriod ? doc.getTextWidth(cleanPeriod) : 0;
          if (cleanPeriod) doc.text(cleanPeriod, pageWidth - cfg.margin, y, { align: 'right' });

          const availableWidth = contentWidth - periodWidth - 15;

          // Primary (bold)
          doc.setFont('helvetica', 'bold');
          doc.text(cleanPrimary, cfg.margin, y);
          const primaryWidth = doc.getTextWidth(cleanPrimary);

          // " | " + Secondary (italic)
          if (cleanSecondary) {
            const sep = '  |  ';
            doc.setFont('helvetica', 'normal');
            const sepWidth = doc.getTextWidth(sep);
            doc.setFont('helvetica', 'italic');
            const secWidth = doc.getTextWidth(cleanSecondary);

            if (primaryWidth + sepWidth + secWidth <= availableWidth) {
              doc.setFont('helvetica', 'normal');
              doc.text(sep, cfg.margin + primaryWidth, y);
              doc.setFont('helvetica', 'italic');
              doc.text(cleanSecondary, cfg.margin + primaryWidth + sepWidth, y);
            } else {
              y += cfg.bodySize * cfg.lineHeight;
              doc.setFont('helvetica', 'italic');
              doc.text(cleanSecondary, cfg.margin, y);
            }
          }

          y += cfg.bodySize * cfg.lineHeight;
        }

        // ========================
        // === RENDERING LOGIC  ===
        // ========================

        // 1. Name
        addText(data.name, cfg.nameSize, 'bold', { align: 'center', bottomSpacing: 2 });

        // 2. Subtitle
        if (data.subtitle) {
          addText(data.subtitle, cfg.subtitleSize, 'normal', { align: 'center', color: HEADER_COLOR, bottomSpacing: 3 });
        }

        // 3. Contact
        addText(data.contact, cfg.contactSize, 'normal', { align: 'center', bottomSpacing: 8 });

        // 4. Summary
        if (data.summary) {
          addSectionHeader('Professional Summary');
          addText(data.summary, cfg.bodySize, 'normal', { bottomSpacing: 4, emphasis: true });
        }

        // 5. Skills
        if (data.skills && data.skills.length > 0) {
          addSectionHeader('Skills');
          addInlineList(data.skills);
        }

        // 6. Experience
        if (data.experience && data.experience.length > 0) {
          addSectionHeader('Experience');
          data.experience.forEach(exp => {
            checkPageBreak(30);
            const location = (exp.location && !/^n\/a$/i.test(exp.location)) ? exp.location : '';
            const company = exp.company + (location ? ' \u2014 ' + location : '');
            const period = (exp.period && !/^n\/a$/i.test(exp.period)) ? exp.period : '';
            addEntryHeader(exp.title, company, period);
            y += 2;
            if (exp.points && Array.isArray(exp.points)) { exp.points.forEach(p => addBullet(p)); }
            y += cfg.jobBottom;
          });
        }

        // 7. Featured Projects
        if (data.projects && data.projects.length > 0) {
          addSectionHeader('Featured Projects');
          data.projects.forEach(proj => {
            checkPageBreak(30);
            // Support old schema (name/description) and new schema (title/platform/period/points)
            const title = proj.title || proj.name || '';
            const platform = proj.platform || '';
            const period = proj.period || '';
            addEntryHeader(title, platform, period);

            if (proj.points && Array.isArray(proj.points)) {
              y += 2;
              proj.points.forEach(p => addBullet(p));
            } else if (proj.description) {
              addText(proj.description, cfg.bodySize, 'normal', { bottomSpacing: 4 });
            }
            y += cfg.jobBottom;
          });
        }

        // 8. Education
        if (data.education && data.education.length > 0) {
          addSectionHeader('Education');
          data.education.forEach(edu => {
            checkPageBreak(20);
            const yearText = (edu.year && !/^n\/a$/i.test(edu.year)) ? edu.year : '';
            addEntryHeader(edu.degree, edu.school, yearText);
            y += 2;
          });
        }

        // 9. Certifications (inline)
        if (data.certifications && data.certifications.length > 0) {
          addSectionHeader('Certifications');
          // Support old schema (array of objects) and new schema (array of strings)
          const certStrings = data.certifications.map(cert => {
            if (typeof cert === 'string') return cert;
            let text = cert.name || '';
            const issuer = (cert.issuer && !/^(n\/a|none|unknown|ongoing)$/i.test(cert.issuer)) ? cert.issuer : '';
            const yr = (cert.year && !/^(n\/a|none|unknown|ongoing|present)$/i.test(cert.year)) ? cert.year : '';
            if (issuer) text += ' - ' + issuer;
            if (yr) text += ' (' + yr + ')';
            return text;
          }).filter(Boolean);
          addInlineList(certStrings);
        }
      }

      // --- Auto-fit loop: use the first config that fits one page ---
      const filename = `Resume_${(data.name || 'Generated').replace(/\s+/g, '_')}.pdf`;
      for (const cfg of configs) {
        const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'letter' });
        renderResume(doc, cfg);
        if (doc.internal.getNumberOfPages() === 1) {
          return { doc, pages: 1, filename };
        }
      }

      // Fallback: keep the tightest attempt even if it spills to a second page
      const fallbackDoc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'letter' });
      renderResume(fallbackDoc, configs[configs.length - 1]);
      return { doc: fallbackDoc, pages: fallbackDoc.internal.getNumberOfPages(), filename };
    }

    window.PocketResumePdf = {
        buildProfessionalPdf
    };
})();
