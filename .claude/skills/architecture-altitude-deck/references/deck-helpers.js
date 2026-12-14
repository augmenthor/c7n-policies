/**
 * deck-helpers.js — reusable toolkit for architecture "altitude" decks.
 *
 * Copy this file next to your generator (gen.js) and use it like:
 *
 *   const pptxgen = require("pptxgenjs");
 *   const { newDeck } = require("./deck-helpers");
 *   const D = newDeck(pptxgen);           // sets 16:9 wide layout + palette
 *   const { p, C, W, H, M } = D;          // pres, colors, width, height, margin
 *
 *   const s = D.slide(C.ICE);             // a light content slide
 *   D.kicker(s, "Context · 1 of 3");
 *   D.title(s, "Three practices decide at three altitudes");
 *   D.card(s, M, 1.7, 6, 4);
 *   D.hashChip(s, M+0.3, 5.0, "blob", "9f3c1a2…", C.TEAL);
 *   D.pageNum(s, "Deck footer");
 *   ...
 *   D.attachNotes([ "notes for slide 1", "notes for slide 2", ... ]);
 *   p.writeFile({ fileName: "/abs/path/deck.pptx" }).then(f => console.log("WROTE", f));
 *
 * Design intent (why these choices):
 *  - Dark title/section/closing slides, light content slides (a "sandwich").
 *  - One color per altitude (EA/SA/SW), used as badges + accents, never all-equal.
 *  - A monospace content-hash / id "chip" is the single recurring motif — it carries
 *    the "addressed and linked" idea visually across the whole deck.
 *  - Serif headers (Cambria) + sans body (Calibri): both render true-to-width, which
 *    matters because image-based QA is usually unavailable in this environment.
 *  - No AI-slide tells: no title underlines, no edge/accent stripes, no cream bg.
 */

function newDeck(pptxgen, opts = {}) {
    const p = new pptxgen();
    p.layout = "LAYOUT_WIDE"; // 13.3in x 7.5in — set BEFORE adding any slide
    p.author = opts.author || "Architecture Practice";
    p.title = opts.title || "Architecture deck";

    // ---- palette (hex only, no '#', no alpha) ----
    const C = {
        NAVY: "15213A", NAVY2: "1E2761", INK: "1A2233", MUTED: "657089",
        ICE: "EEF3FB", PANEL: "FFFFFF", PANEL2: "E4ECF9", LINE: "C9D6EC",
        TEAL: "0E9C82", TEALL: "D6F1EA",        // "verified / hash / integrity" accent
        AMBER: "D98A2B", AMBERL: "F7E7CE",      // "change / lifecycle / caution" accent
        WHITE: "FFFFFF", DARKCARD: "1C2C4C", DARKPANEL: "0F1B33",
        // altitude colors + their light tints
        EA: "1E2761", SA: "0E7C86", SW: "5A3E8C",
        EAL: "DBE0F2", SAL: "D2ECEE", SWL: "E6DEF3"
    };
    const HEAD = "Cambria", BODY = "Calibri", MONO = "Consolas";
    const W = 13.3, H = 7.5, M = 0.6;
    const SLIDES = [];

    const slide = (bgColor) => {
        const s = p.addSlide();
        s.background = { color: bgColor || C.PANEL };
        SLIDES.push(s);
        return s;
    };

    const title = (s, t, o = {}) =>
        s.addText(t, { x: M, y: o.y || 0.42, w: W - 2 * M, h: o.h || 0.9, fontFace: HEAD,
            fontSize: o.size || 30, bold: true, color: o.color || C.INK, align: "left",
            valign: "middle", margin: 0, lineSpacingMultiple: o.lsm });

    const kicker = (s, t, color) =>
        s.addText(String(t).toUpperCase(), { x: M, y: 0.28, w: W - 2 * M, h: 0.3,
            fontFace: BODY, fontSize: 12, bold: true, color: color || C.TEAL,
            charSpacing: 3, align: "left", margin: 0 });

    /** Rounded card with a soft shadow (no edge stripes — those read as AI filler). */
    const card = (s, x, y, w, h, fill, line) =>
        s.addShape(p.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.06,
            fill: { color: fill || C.PANEL }, line: { color: line || C.LINE, width: 1 },
            shadow: { type: "outer", color: "9BB0CE", blur: 6, offset: 2, angle: 90, opacity: 0.28 } });

    /** The signature motif: a monospace hash / id pill. */
    const hashChip = (s, x, y, label, sha, color) => {
        const w = 2.15, h = 0.34, c = color || C.TEAL;
        s.addShape(p.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.08,
            fill: { color: "F1F6FB" }, line: { color: c, width: 1 } });
        s.addText([
            { text: label ? label + " " : "", options: { fontFace: BODY, fontSize: 9, bold: true, color: c } },
            { text: sha, options: { fontFace: MONO, fontSize: 9, color: C.INK } }
        ], { x: x + 0.05, y, w: w - 0.1, h, align: "center", valign: "middle", margin: 0 });
        return w;
    };

    /** A rounded square altitude badge (EA/SA/SW), optionally with a label beside it. */
    const layerPill = (s, x, y, code, color, label) => {
        s.addShape(p.ShapeType.roundRect, { x, y, w: 0.62, h: 0.62, rectRadius: 0.1, fill: { color } });
        s.addText(code, { x, y, w: 0.62, h: 0.62, align: "center", valign: "middle",
            fontFace: HEAD, fontSize: 17, bold: true, color: C.WHITE, margin: 0 });
        if (label) s.addText(label, { x: x + 0.72, y, w: 3.2, h: 0.62, align: "left",
            valign: "middle", fontFace: BODY, fontSize: 13, bold: true, color: C.INK, margin: 0 });
    };

    /** Bulleted list. items: array of strings or {t, c?, b?}. Use code:"2022" bullets,
     *  never a literal •, and paraSpaceAfter for spacing (lineSpacing makes huge gaps). */
    const bullets = (s, items, x, y, w, h, o = {}) =>
        s.addText(items.map((it) => {
            const obj = typeof it === "string" ? { t: it } : it;
            return { text: obj.t, options: { bullet: { code: "2022", indent: 14 }, breakLine: true,
                fontFace: BODY, fontSize: o.size || 13.5, color: obj.c || C.INK, bold: !!obj.b,
                paraSpaceAfter: o.gap != null ? o.gap : 8 } };
        }), { x, y, w, h, valign: "top", margin: 0 });

    /** Footer page number + left label. Skip on dark section slides for contrast. */
    const pageNum = (s, footer, n) => {
        if (n != null) s.addText(String(n).padStart(2, "0"), { x: W - 1.0, y: H - 0.5, w: 0.5,
            h: 0.3, align: "right", fontFace: BODY, fontSize: 10, color: C.MUTED, margin: 0 });
        if (footer) s.addText(footer, { x: M, y: H - 0.5, w: 6, h: 0.3, align: "left",
            fontFace: BODY, fontSize: 9, color: C.MUTED, margin: 0 });
    };

    const rightArrow = (s, x, y, size, color) =>
        s.addShape(p.ShapeType.rightArrow, { x, y, w: size || 0.4, h: size || 0.4,
            fill: { color: color || C.MUTED }, line: { type: "none" } });
    const upArrow = (s, x, y, h, color) =>
        s.addShape(p.ShapeType.upArrow, { x, y, w: 0.22, h, fill: { color: color || C.TEAL }, line: { type: "none" } });

    /** Attach speaker notes by slide order. Pass an array aligned to slide creation order. */
    const attachNotes = (notesArray) =>
        SLIDES.forEach((s, i) => s.addNotes(notesArray[i] || ""));

    return { p, C, HEAD, BODY, MONO, W, H, M, SLIDES,
        slide, title, kicker, card, hashChip, layerPill, bullets, pageNum,
        rightArrow, upArrow, attachNotes };
}

module.exports = { newDeck };
