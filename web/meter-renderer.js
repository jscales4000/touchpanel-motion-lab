// Adapted from the AV meter study. Static markings are cached separately.
const normalized = (db) => Math.max(0, Math.min(1, (db + 60) / 60));
class MeterRenderer {
    constructor(canvas, style) {
        this.canvas = canvas;
        this.style = style;
        this.base = document.createElement('canvas');
        this.w = 1;
        this.h = 1;
        this.dpr = 1;
        this.textScale = 1;
        this.ink = '';
        this.dim = '';
        this.track = '';
        this.accent = '';
        this.warn = '';
        this.danger = '';
        const ctx = canvas.getContext('2d', { alpha: true });
        if (!ctx)
            throw Error('2D canvas unavailable');
        this.ctx = ctx;
        this.resize();
    }
    resize() {
        const r = this.canvas.getBoundingClientRect();
        this.w = Math.max(1, r.width);
        this.h = Math.max(1, r.height);
        this.dpr = Math.min(devicePixelRatio || 1, 2);
        this.canvas.width = Math.round(this.w * this.dpr);
        this.canvas.height = Math.round(this.h * this.dpr);
        this.base.width = this.canvas.width;
        this.base.height = this.canvas.height;
        const css = getComputedStyle(this.canvas);
        this.ink = css.getPropertyValue('--vu-ink').trim();
        this.dim = css.getPropertyValue('--vu-dim').trim();
        this.track = css.getPropertyValue('--vu-track').trim();
        this.accent = css.getPropertyValue('--vu-accent').trim();
        this.warn = css.getPropertyValue('--vu-warn').trim();
        this.danger = css.getPropertyValue('--vu-danger').trim();
        this.textScale = parseFloat(css.getPropertyValue('--vu-text-scale')) || 1;
        const c = this.base.getContext('2d');
        c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        this.background(c);
    }
    color(n) { return n > .95 ? this.danger : n > .8 ? this.warn : this.accent; }
    text(c, s, x, y, size = 11) { c.font = `500 ${size * this.textScale}px system-ui, sans-serif`; c.fillStyle = this.dim; c.textAlign = 'center'; c.fillText(s, x, y); }
    dial() { const cy = this.style === 'halo' ? this.h * .68 : Math.min(this.h * .68, this.h - 52 * this.textScale); return { cx: this.w / 2, cy, r: Math.max(12, Math.min(this.w * .32, this.h * .42, cy - 28 - 12 * this.textScale)) }; }
    line(c, x, y, x2, y2, color, width = 1) { c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.strokeStyle = color; c.lineWidth = width; c.stroke(); }
    arc(c, r, start, end, color, width) { c.beginPath(); c.arc(this.w / 2, this.dial().cy, r, start, end); c.strokeStyle = color; c.lineWidth = width; c.stroke(); }
    background(c) {
        const { w, h } = this, left = w * .08, right = w * .92, y = h * .52;
        if (this.style === 'ribbon' || this.style === 'ladder') {
            const bh = this.style === 'ribbon' ? 18 : 56;
            if (this.style === 'ribbon') {
                c.fillStyle = this.track;
                c.beginPath();
                (c.roundRect || c.rect).call(c, left, y - bh / 2, right - left, bh, 9);
                c.fill();
            }
            else
                for (let i = 0; i < 32; i++) {
                    c.fillStyle = this.track;
                    c.fillRect(left + i * (right - left) / 32, y - 28, (right - left) / 32 - 4, 56);
                }
            for (const db of [-60, -48, -36, -24, -12, 0]) {
                const x = left + normalized(db) * (right - left);
                this.line(c, x, y + bh / 2 + 8, x, y + bh / 2 + 13, this.dim);
                this.text(c, String(db), x, y + bh / 2 + 31);
            }
            this.text(c, 'INPUT LEVEL', left + 40, y - 55);
            this.text(c, 'PEAK HOLD', right - 40, y - 55);
        }
        else {
            const { r, cx, cy } = this.dial();
            if (this.style === 'halo')
                this.arc(c, r, Math.PI * 1.1, Math.PI * 1.9, this.track, 16);
            else {
                c.fillStyle = this.track;
                c.beginPath();
                (c.roundRect || c.rect).call(c, w * .08, h * .05, w * .84, h * .9, 18);
                c.fill();
                this.arc(c, r, Math.PI * 1.1, Math.PI * 1.9, this.dim, 1);
                this.arc(c, r, Math.PI * 1.74, Math.PI * 1.9, this.danger, 3);
            }
            for (let i = 0; i <= 20; i++) {
                const a = Math.PI * (1.1 + .8 * i / 20), major = i % 4 === 0;
                this.line(c, cx + Math.cos(a) * (r + 13), cy + Math.sin(a) * (r + 13), cx + Math.cos(a) * (r + (major ? 22 : 17)), cy + Math.sin(a) * (r + (major ? 22 : 17)), this.dim);
                if (major)
                    this.text(c, String(-60 + i * 3), cx + Math.cos(a) * (r + 36), cy + Math.sin(a) * (r + 36) + 4, 10);
            }
            if (this.style === 'needle') {
                this.text(c, 'MICROPHONE', cx, cy + 28 * this.textScale, 12);
                this.text(c, 'dBFS · LEVEL', cx, cy + 47 * this.textScale, 10);
            }
        }
    }
    draw(s) {
        const c = this.ctx, { w, h } = this;
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, this.canvas.width, this.canvas.height);
        c.drawImage(this.base, 0, 0);
        c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        const n = normalized(s.db), peak = normalized(s.peak), inactive = s.status === 'muted' || s.status === 'disconnected';
        if (inactive) {
            this.text(c, s.status === 'muted' ? 'MIC MUTED' : 'WAITING FOR SIGNAL', w / 2, this.style === 'halo' || this.style === 'needle' ? this.dial().cy : h * .32, 12);
            return;
        }
        const left = w * .08, span = w * .84, y = h * .52;
        if (this.style === 'ribbon') {
            if (n > 0) {
                const g = c.createLinearGradient(left, 0, left + span, 0);
                g.addColorStop(0, this.accent);
                g.addColorStop(.8, this.accent);
                g.addColorStop(.95, this.warn);
                g.addColorStop(1, this.danger);
                c.fillStyle = g;
                c.beginPath();
                (c.roundRect || c.rect).call(c, left, y - 9, Math.max(1, span * n), 18, Math.min(9, span * n / 2));
                c.fill();
            }
            this.line(c, left + span * peak, y - 15, left + span * peak, y + 15, this.ink, 2);
        }
        else if (this.style === 'ladder') {
            for (let i = 0; i < 32; i++) {
                if ((i + .5) / 32 > n)
                    break;
                c.fillStyle = this.color((i + 1) / 32);
                c.fillRect(left + i * span / 32, y - 28, span / 32 - 4, 56);
            }
            this.line(c, left + Math.min(31, Math.floor(peak * 32)) * span / 32, y - 37, left + Math.min(31, Math.floor(peak * 32)) * span / 32 + span / 32 - 4, y - 37, this.ink, 3);
        }
        else {
            const { r, cx, cy } = this.dial(), a = Math.PI * (1.1 + .8 * n);
            if (this.style === 'halo') {
                this.arc(c, r, Math.PI * 1.1, a, this.color(n), 16);
                const pa = Math.PI * (1.1 + .8 * peak);
                this.line(c, cx + Math.cos(pa) * (r - 13), cy + Math.sin(pa) * (r - 13), cx + Math.cos(pa) * (r + 13), cy + Math.sin(pa) * (r + 13), this.ink, 2);
                c.font = `500 ${36 * this.textScale}px system-ui,sans-serif`;
                c.textAlign = 'center';
                c.fillStyle = this.ink;
                c.fillText(Math.round(s.db).toString(), cx, cy + 5 * this.textScale);
                this.text(c, 'dBFS', cx, cy + 25 * this.textScale);
            }
            else {
                this.line(c, cx, cy, cx + Math.cos(a) * (r - 7), cy + Math.sin(a) * (r - 7), this.accent, 3);
                c.fillStyle = this.ink;
                c.beginPath();
                c.arc(cx, cy, 7, 0, Math.PI * 2);
                c.fill();
                c.fillStyle = this.track;
                c.beginPath();
                c.arc(cx, cy, 3, 0, Math.PI * 2);
                c.fill();
            }
        }
    }
    destroy() { this.base.width = this.base.height = 1; this.canvas.width = this.canvas.height = 1; }
}
