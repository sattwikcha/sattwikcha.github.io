export function readPalette() {
    const cs = getComputedStyle(document.documentElement);
    return {
        visor: cs.getPropertyValue('--kv-visor').trim() || '#0d1923',
        glow: cs.getPropertyValue('--kv-glow').trim() || '#7de3d3',
        cheek: cs.getPropertyValue('--kv-cheek').trim() || '#f0a38f',
        frame: cs.getPropertyValue('--kv-frame').trim() || '#e8eef6',
    };
}
function star(ctx, x, y, r, rot) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
        const a = rot + (i * Math.PI) / 5 - Math.PI / 2;
        const rr = i % 2 ? r * 0.45 : r;
        ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
}
function heart(ctx, x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.35);
    ctx.bezierCurveTo(x - s * 1.1, y - s * 0.35, x - s * 0.45, y - s * 1.05, x, y - s * 0.45);
    ctx.bezierCurveTo(x + s * 0.45, y - s * 1.05, x + s * 1.1, y - s * 0.35, x, y + s * 0.35);
    ctx.fill();
}
function rr(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
}
/** Draw the face into a canvas of any size. `fillBg` paints the visor colour (used for the 3D texture). */
export function drawFace(ctx, W, H, s, pal, fillBg = false) {
    ctx.save();
    ctx.clearRect(0, 0, W, H);
    if (fillBg) {
        ctx.fillStyle = pal.visor;
        ctx.fillRect(0, 0, W, H);
    }
    const u = Math.min(W, H) / 100;
    const cx = W / 2 + s.lookX * 9 * u;
    const cy = H * 0.46 + s.lookY * 6 * u;
    const ex = 19 * u;
    ctx.fillStyle = pal.glow;
    ctx.strokeStyle = pal.glow;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = pal.glow;
    ctx.shadowBlur = 6 * u;
    ctx.lineWidth = 5 * u;
    const eyeW = 11 * u, eyeH = 20 * u;
    const openEyes = (scaleH = 1, dy = 0) => {
        const h = Math.max(eyeH * scaleH * (1 - s.blink), 2.2 * u);
        for (const side of [-1, 1]) {
            rr(ctx, cx + side * ex - eyeW / 2, cy - h / 2 + dy, eyeW, h, eyeW / 2);
            ctx.fill();
        }
    };
    const arcEyes = () => {
        for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.arc(cx + side * ex, cy + 4 * u, 8 * u, Math.PI * 1.1, Math.PI * 1.9);
            ctx.stroke();
        }
    };
    const mouthY = cy + 22 * u;
    const smile = (w, depth) => {
        ctx.beginPath();
        ctx.moveTo(cx - w * u, mouthY);
        ctx.quadraticCurveTo(cx, mouthY + depth * u, cx + w * u, mouthY);
        ctx.stroke();
    };
    const talkMouth = (base) => {
        const open = Math.max(base, s.mouth);
        if (open < 0.08)
            return false;
        const w = (9 + open * 4) * u, h = (2 + open * 13) * u;
        ctx.beginPath();
        ctx.ellipse(cx, mouthY + h / 3, w, h / 2 + u, 0, 0, Math.PI * 2);
        ctx.fill();
        return true;
    };
    const cheeks = () => {
        ctx.save();
        ctx.shadowBlur = 0;
        ctx.fillStyle = pal.cheek;
        ctx.globalAlpha = 0.55;
        for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.ellipse(cx + side * 31 * u, cy + 14 * u, 6 * u, 3.4 * u, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    };
    switch (s.emotion) {
        case 'neutral':
            openEyes();
            if (!talkMouth(0))
                smile(7, 4);
            break;
        case 'happy':
            if (s.blink > 0.5)
                openEyes();
            else
                arcEyes();
            cheeks();
            if (!talkMouth(0))
                smile(11, 9);
            break;
        case 'excited': {
            const r = 11 * u * (1 + Math.sin(s.t * 8) * 0.08);
            ctx.fillStyle = '#ffd36e';
            ctx.shadowColor = '#ffd36e';
            star(ctx, cx - ex, cy, r, s.t * 1.5);
            star(ctx, cx + ex, cy, r, -s.t * 1.5);
            ctx.fillStyle = pal.glow;
            ctx.shadowColor = pal.glow;
            talkMouth(0.55);
            cheeks();
            break;
        }
        case 'love': {
            const k = 1 + Math.sin(s.t * 6) * 0.1;
            ctx.fillStyle = pal.cheek;
            ctx.shadowColor = pal.cheek;
            heart(ctx, cx - ex, cy + 2 * u, 11 * u * k);
            heart(ctx, cx + ex, cy + 2 * u, 11 * u * k);
            ctx.fillStyle = pal.glow;
            ctx.shadowColor = pal.glow;
            if (!talkMouth(0))
                smile(9, 8);
            break;
        }
        case 'laughing': {
            const j = Math.sin(s.t * 22) * 1.5 * u;
            for (const side of [-1, 1]) {
                ctx.beginPath();
                ctx.moveTo(cx + side * ex - side * 7 * u, cy - 7 * u + j);
                ctx.lineTo(cx + side * ex + side * 3 * u, cy + j);
                ctx.lineTo(cx + side * ex - side * 7 * u, cy + 7 * u + j);
                ctx.stroke();
            }
            ctx.beginPath();
            ctx.moveTo(cx - 13 * u, mouthY - 2 * u + j);
            ctx.lineTo(cx + 13 * u, mouthY - 2 * u + j);
            ctx.quadraticCurveTo(cx, mouthY + 22 * u + j, cx - 13 * u, mouthY - 2 * u + j);
            ctx.fill();
            cheeks();
            break;
        }
        case 'thinking': {
            for (const side of [-1, 1]) {
                const h = side < 0 ? eyeH * 0.55 : eyeH * 0.95;
                rr(ctx, cx + side * ex - eyeW / 2 + 4 * u, cy - h / 2 - 5 * u, eyeW, Math.max(h * (1 - s.blink), 2 * u), eyeW / 2);
                ctx.fill();
            }
            ctx.beginPath();
            ctx.moveTo(cx - 4 * u, mouthY + 1 * u);
            ctx.lineTo(cx + 9 * u, mouthY - 2 * u);
            ctx.stroke();
            for (let i = 0; i < 3; i++) {
                const a = (Math.sin(s.t * 4 - i * 0.8) + 1) / 2;
                ctx.globalAlpha = 0.35 + a * 0.65;
                ctx.beginPath();
                ctx.arc(cx + 32 * u + i * 7 * u, cy - 26 * u - i * 5 * u, (2 + i) * u, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
            break;
        }
        case 'sad': {
            for (const side of [-1, 1]) {
                const x = cx + side * ex;
                ctx.beginPath();
                ctx.moveTo(x - eyeW / 2, cy - 4 * u + side * 3 * u);
                ctx.lineTo(x + eyeW / 2, cy - 4 * u - side * 3 * u);
                ctx.lineTo(x + eyeW / 2, cy + 7 * u);
                ctx.quadraticCurveTo(x, cy + 13 * u, x - eyeW / 2, cy + 7 * u);
                ctx.closePath();
                ctx.fill();
            }
            ctx.beginPath();
            ctx.moveTo(cx - 9 * u, mouthY + 5 * u);
            ctx.quadraticCurveTo(cx, mouthY - 4 * u, cx + 9 * u, mouthY + 5 * u);
            ctx.stroke();
            const ph = (s.t * 0.9) % 1;
            ctx.save();
            ctx.fillStyle = '#8fd0ff';
            ctx.shadowColor = '#8fd0ff';
            ctx.globalAlpha = 1 - ph * 0.6;
            const tx = cx - ex - 2 * u, ty = cy + 12 * u + ph * 26 * u;
            ctx.beginPath();
            ctx.moveTo(tx, ty - 5 * u);
            ctx.quadraticCurveTo(tx + 4.5 * u, ty + 2 * u, tx, ty + 3.5 * u);
            ctx.quadraticCurveTo(tx - 4.5 * u, ty + 2 * u, tx, ty - 5 * u);
            ctx.fill();
            ctx.restore();
            break;
        }
        case 'listening':
            openEyes(1.15);
            if (!talkMouth(0)) {
                ctx.beginPath();
                ctx.ellipse(cx, mouthY + 1 * u, 4 * u, 4.5 * u, 0, 0, Math.PI * 2);
                ctx.stroke();
            }
            ctx.save();
            ctx.lineWidth = 3 * u;
            for (let i = 0; i < 3; i++) {
                const a = (Math.sin(s.t * 5 - i) + 1) / 2;
                ctx.globalAlpha = 0.25 + a * 0.75;
                ctx.beginPath();
                ctx.arc(cx + 34 * u, cy, (6 + i * 6) * u, -0.6, 0.6);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(cx - 34 * u, cy, (6 + i * 6) * u, Math.PI - 0.6, Math.PI + 0.6);
                ctx.stroke();
            }
            ctx.restore();
            break;
        case 'grumpy':
            openEyes(0.6, 3 * u);
            for (const side of [-1, 1]) {
                ctx.beginPath();
                ctx.moveTo(cx + side * ex - side * 9 * u, cy - 14 * u);
                ctx.lineTo(cx + side * ex + side * 7 * u, cy - 7 * u);
                ctx.stroke();
            }
            if (!talkMouth(0)) {
                ctx.beginPath();
                ctx.moveTo(cx - 9 * u, mouthY + 4 * u);
                ctx.quadraticCurveTo(cx, mouthY - 2 * u, cx + 9 * u, mouthY + 4 * u);
                ctx.stroke();
            }
            break;
        case 'sleeping':
            for (const side of [-1, 1]) {
                ctx.beginPath();
                ctx.arc(cx + side * ex, cy - 2 * u, 7 * u, Math.PI * 0.15, Math.PI * 0.85);
                ctx.stroke();
            }
            ctx.beginPath();
            ctx.ellipse(cx, mouthY + 2 * u, 3 * u, 2.4 * u + Math.sin(s.t * 2) * u, 0, 0, Math.PI * 2);
            ctx.fill();
            break;
    }
    // Thick-rimmed glasses: the geek touch. Drawn last so they sit over every expression.
    ctx.save();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = pal.frame;
    ctx.lineWidth = 3.2 * u;
    const gw = 27 * u, gh = 23 * u, gy = H * 0.46 + s.lookY * 4 * u - gh / 2, gx = W / 2 + s.lookX * 7 * u;
    for (const side of [-1, 1]) {
        rr(ctx, gx + side * ex - gw / 2, gy, gw, gh, 6 * u);
        ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(gx - ex + gw / 2, gy + gh * 0.32);
    ctx.quadraticCurveTo(gx, gy + gh * 0.12, gx + ex - gw / 2, gy + gh * 0.32);
    ctx.stroke();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = '#ffffff';
    for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(gx + side * ex - gw / 2 + 4 * u, gy + 3 * u);
        ctx.lineTo(gx + side * ex - gw / 2 + 10 * u, gy + 3 * u);
        ctx.lineTo(gx + side * ex - gw / 2 + 4 * u, gy + 12 * u);
        ctx.closePath();
        ctx.fill();
    }
    ctx.restore();
    ctx.restore();
}
