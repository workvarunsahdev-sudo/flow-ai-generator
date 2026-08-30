/**
 * Flat 2D cartoon renderer — bold outlines, solid colors, zero 3D.
 */
const Renderer = (() => {
  const T = () => performance.now() / 1000;
  const OUTLINE = '#1a1a2e';
  const LINE = 3;

  function stroke() {
    return { strokeStyle: OUTLINE, lineWidth: LINE, lineJoin: 'round', lineCap: 'round' };
  }

  function fillStroke(ctx, draw) {
    ctx.save();
    Object.assign(ctx, stroke());
    draw();
    ctx.stroke();
    ctx.restore();
  }

  function flatShadow(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.fillRect(x + 4, y + 4, w, h);
  }

  function drawRoom(ctx, W, H) {
    const floorY = H * 0.52;

    // Sky wall — flat stripes
    const stripes = ['#5c2d8a', '#7b3fa8', '#5c2d8a', '#4a2570'];
    const sh = (floorY) / stripes.length;
    stripes.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(0, i * sh, W, sh + 1);
    });

    // Cartoon wainscoting
    ctx.fillStyle = '#3d2060';
    ctx.fillRect(0, floorY - 20, W, 20);
    ctx.fillStyle = '#ffd93d';
    ctx.fillRect(0, floorY - 20, W, 4);

    // Checkerboard floor — flat 2D
    const tile = 40;
    for (let y = floorY; y < H; y += tile) {
      for (let x = 0; x < W; x += tile) {
        const alt = ((x / tile) + (y / tile)) % 2;
        ctx.fillStyle = alt ? '#f0e6d3' : '#d4c4a8';
        ctx.fillRect(x, y, tile, tile);
      }
    }

    // Floor outline
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = LINE;
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.lineTo(W, floorY);
    ctx.stroke();

    // Flat chandelier
    const cx = W / 2;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, 50);
    ctx.stroke();
    ctx.fillStyle = '#ffd93d';
    ctx.beginPath();
    ctx.arc(cx, 55, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (let i = -2; i <= 2; i++) {
      const lx = cx + i * 22;
      ctx.fillStyle = '#ffeb3b';
      ctx.fillRect(lx - 6, 58, 12, 14);
      ctx.strokeRect(lx - 6, 58, 12, 14);
    }
  }

  function drawFurniture(ctx, f) {
    ctx.save();
    ctx.translate(f.x + f.w / 2, f.y + f.h / 2);
    ctx.rotate(f.angle);
    flatShadow(ctx, -f.w / 2, -f.h / 2, f.w, f.h);

    if (f.type === 'table') {
      ctx.fillStyle = '#8B4513';
      ctx.fillRect(-f.w / 2, -f.h / 2, f.w, f.h);
      ctx.strokeRect(-f.w / 2, -f.h / 2, f.w, f.h);
      ctx.fillStyle = '#fff5e6';
      ctx.fillRect(-f.w / 2 + 4, -f.h / 2 - 10, f.w - 8, 12);
      ctx.strokeRect(-f.w / 2 + 4, -f.h / 2 - 10, f.w - 8, 12);
      ctx.font = '14px sans-serif';
      ctx.fillText('🍷', -f.w / 4 - 7, -f.h / 2 - 1);
      ctx.fillText('🍷', f.w / 4 - 7, -f.h / 2 - 1);
    } else if (f.type === 'sofa') {
      ctx.fillStyle = '#c62828';
      ctx.fillRect(-f.w / 2, -f.h / 2, f.w, f.h);
      ctx.strokeRect(-f.w / 2, -f.h / 2, f.w, f.h);
      ctx.fillStyle = '#e53935';
      ctx.fillRect(-f.w / 2 + 6, -f.h / 2 + 6, f.w - 12, f.h / 2);
      ctx.strokeRect(-f.w / 2 + 6, -f.h / 2 + 6, f.w - 12, f.h / 2);
    } else if (f.type === 'buffet') {
      ctx.fillStyle = '#6d4c2a';
      ctx.fillRect(-f.w / 2, -f.h / 2, f.w, f.h);
      ctx.strokeRect(-f.w / 2, -f.h / 2, f.w, f.h);
      ctx.font = '16px sans-serif';
      ctx.fillText('🫘🫘🫘', -20, 5);
    } else if (f.type === 'plant') {
      ctx.fillStyle = '#5d3a1a';
      ctx.fillRect(-10, 0, 20, f.h / 2);
      ctx.strokeRect(-10, 0, 20, f.h / 2);
      ctx.fillStyle = '#43a047';
      ctx.beginPath();
      ctx.arc(0, -14, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFan(ctx, f) {
    ctx.save();
    ctx.translate(f.x, f.y);
    if (f.knocked) ctx.rotate(Math.sin(T() * 10) * 0.15);

    ctx.fillStyle = '#757575';
    ctx.fillRect(-5, 0, 10, 24);
    ctx.strokeRect(-5, 0, 10, 24);
    ctx.fillStyle = f.knocked ? '#ff4081' : '#bdbdbd';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.rotate(f.knocked ? f.spin : T() * 3);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = f.knocked ? '#ff80ab' : '#e0e0e0';
      ctx.fillRect(-4, -28, 8, 28);
      ctx.strokeRect(-4, -28, 8, 28);
    }
    ctx.restore();
    ctx.restore();
  }

  function drawBean(ctx, b) {
    if (b.collected) return;
    const bob = Math.sin(b.bob) * 4;
    ctx.save();
    ctx.translate(b.x, b.y + bob);

    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.beginPath();
    ctx.ellipse(2, 10, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#6d3b1a';
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🫘', 0, -16);
    ctx.restore();
  }

  function drawGuest(ctx, g) {
    ctx.save();
    ctx.translate(g.x, g.y + Math.sin(g.wobble) * 2);

    // Flat shadow
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.beginPath();
    ctx.ellipse(2, g.radius + 6, g.radius * 0.8, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    const hx = g.facing * 14;

    // Legs — simple cartoon sticks
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-8, g.radius - 2);
    ctx.lineTo(-10, g.radius + 14);
    ctx.moveTo(8, g.radius - 2);
    ctx.lineTo(10, g.radius + 14);
    ctx.stroke();

    // Body — flat rectangle torso
    ctx.fillStyle = g.suitLight || '#3949ab';
    ctx.fillRect(-g.radius + 2, -g.radius / 2, (g.radius - 2) * 2, g.radius + 4);
    ctx.strokeRect(-g.radius + 2, -g.radius / 2, (g.radius - 2) * 2, g.radius + 4);

    // Bow tie
    ctx.fillStyle = '#e53935';
    ctx.beginPath();
    ctx.moveTo(g.facing * 2 - 8, -2);
    ctx.lineTo(g.facing * 2, 4);
    ctx.lineTo(g.facing * 2 + 8, -2);
    ctx.lineTo(g.facing * 2, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // BIG cartoon head
    ctx.fillStyle = '#ffcc80';
    ctx.beginPath();
    ctx.arc(hx, -g.radius - 14, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = LINE;
    ctx.stroke();

    // Hair — flat shape
    ctx.fillStyle = g.hairColor || '#4e342e';
    ctx.beginPath();
    ctx.arc(hx, -g.radius - 22, 16, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cartoon face
    if (g.state === 'flee') {
      ctx.font = '22px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('😱', hx, -g.radius - 10);
    } else if (g.gasExposure > 30) {
      ctx.font = '20px sans-serif';
      ctx.fillText('🤢', hx, -g.radius - 10);
    } else if (g.state === 'sniff') {
      ctx.font = '18px sans-serif';
      ctx.fillText('👃', hx, -g.radius - 10);
    } else {
      // Dot eyes
      ctx.fillStyle = OUTLINE;
      ctx.beginPath();
      ctx.arc(hx - 6, -g.radius - 16, 3, 0, Math.PI * 2);
      ctx.arc(hx + 6, -g.radius - 16, 3, 0, Math.PI * 2);
      ctx.fill();
      // Simple mouth
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hx, -g.radius - 8, 5, 0.1, Math.PI - 0.1);
      ctx.stroke();
    }

    // Speech bubble — flat cartoon
    if (g.bubbleText && g.bubbleTimer > 0) {
      const tw = g.bubbleText.length * 7 + 16;
      const bx = g.facing * 30;
      const by = -g.radius - 50;
      ctx.fillStyle = '#fff';
      ctx.fillRect(bx - tw / 2, by - 16, tw, 24);
      ctx.strokeRect(bx - tw / 2, by - 16, tw, 24);
      ctx.fillStyle = OUTLINE;
      ctx.font = 'bold 11px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(g.bubbleText, bx, by);
    }

    // Suspicion bar
    if (g.suspicion > 8) {
      ctx.fillStyle = '#333';
      ctx.fillRect(-20, g.radius + 10, 40, 8);
      ctx.fillStyle = g.suspicion > 60 ? '#e53935' : '#ffeb3b';
      ctx.fillRect(-20, g.radius + 10, 40 * (g.suspicion / 100), 8);
      ctx.strokeRect(-20, g.radius + 10, 40, 8);
    }

    ctx.restore();
  }

  function drawDog(ctx, d) {
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(d.angle);

    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.beginPath();
    ctx.ellipse(2, 12, 14, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f9a825';
    ctx.beginPath();
    ctx.ellipse(0, 0, d.radius, d.radius * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f9a825';
    ctx.beginPath();
    ctx.arc(d.radius + 2, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f57f17';
    ctx.fillRect(d.radius, -10, 6, 12);
    ctx.fillRect(d.radius, -2, 6, 12);
    ctx.strokeRect(d.radius, -10, 6, 12);
    ctx.strokeRect(d.radius, -2, 6, 12);

    ctx.fillStyle = OUTLINE;
    ctx.beginPath();
    ctx.arc(d.radius + 10, 0, 4, 0, Math.PI * 2);
    ctx.fill();

    if (d.state === 'track') {
      ctx.font = '16px sans-serif';
      ctx.fillText('👃', -6, -20);
    }
    ctx.restore();
  }

  function drawPlayer(ctx, p, tacoMode, aimAngle) {
    ctx.save();
    ctx.translate(p.x, p.y);

    // Flat shadow
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.beginPath();
    ctx.ellipse(3, p.radius + 6, p.radius, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Aim arrow — flat cartoon
    if (aimAngle !== null) {
      ctx.save();
      ctx.rotate(aimAngle);
      ctx.fillStyle = '#7fff5c';
      ctx.beginPath();
      ctx.moveTo(50, 0);
      ctx.lineTo(38, -8);
      ctx.lineTo(38, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(45, 0);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    ctx.rotate(p.angle);

    // BUTT — cartoon circle, grows when charging
    const butt = 12 + p.buttInflate * 14;
    ctx.fillStyle = tacoMode ? '#ff9800' : '#66bb6a';
    ctx.beginPath();
    ctx.arc(-p.radius - 2, 0, butt, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = LINE;
    ctx.stroke();

    if (p.buttInflate > 0.3) {
      ctx.font = `${14 + p.buttInflate * 12}px sans-serif`;
      ctx.fillText('💨', -p.radius - butt - 4, -6);
    }

    // Body — bean shape, flat green
    ctx.fillStyle = tacoMode ? '#ff5722' : '#8bc34a';
    ctx.beginPath();
    ctx.ellipse(0, 0, p.radius, p.radius * 1.15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.rotate(-p.angle);

    // BIG cartoon head
    ctx.fillStyle = '#ffcc80';
    ctx.beginPath();
    ctx.arc(0, -8, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cheeks — flat pink circles
    const cheek = 5 + p.buttInflate * 5;
    ctx.fillStyle = '#ef9a9a';
    ctx.beginPath();
    ctx.arc(-14, 2, cheek, 0, Math.PI * 2);
    ctx.arc(14, 2, cheek, 0, Math.PI * 2);
    ctx.fill();

    // Eyes — cartoon ovals
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(-7, -12, 6, 8, 0, 0, Math.PI * 2);
    ctx.ellipse(7, -12, 6, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = OUTLINE;
    ctx.beginPath();
    ctx.arc(-6, -11, 3, 0, Math.PI * 2);
    ctx.arc(8, -11, 3, 0, Math.PI * 2);
    ctx.fill();

    // Mischievous grin
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -2, 9, 0.2, Math.PI - 0.2);
    ctx.stroke();

    // Bean cap
    if (!tacoMode) {
      ctx.fillStyle = '#6d3b1a';
      ctx.fillRect(-12, -28, 24, 8);
      ctx.strokeRect(-12, -28, 24, 8);
    } else {
      ctx.font = '22px sans-serif';
      ctx.fillText('🌮', 0, -30);
    }

    ctx.restore();
  }

  function drawGasCloud(ctx, c) {
    const alpha = c.life / c.maxLife;
    const wobble = Math.sin(T() * 5 + c.x * 0.01) * 4;

    // Flat cartoon cloud blobs — no gradient
    const blobs = c.rainbow ? 5 : 3;
    for (let i = 0; i < blobs; i++) {
      const ang = (i / blobs) * Math.PI * 2 + T();
      const bx = c.x + Math.cos(ang) * c.radius * 0.35 + wobble;
      const by = c.y + Math.sin(ang) * c.radius * 0.35;
      const br = c.radius * (0.35 + i * 0.08);

      if (c.rainbow) {
        const hues = ['#ff5252', '#ffeb3b', '#69f0ae', '#40c4ff', '#e040fb'];
        ctx.fillStyle = hues[i % hues.length];
        ctx.globalAlpha = alpha * 0.7;
      } else {
        const greens = ['#aed581', '#9ccc65', '#7cb342'];
        ctx.fillStyle = greens[i % greens.length];
        ctx.globalAlpha = alpha * 0.55;
      }

      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = alpha * 0.8;
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Wavy stink lines — cartoon style
    ctx.strokeStyle = `rgba(56, 94, 35, ${alpha * 0.8})`;
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const sx = c.x + (i - 1) * 12;
      ctx.beginPath();
      ctx.moveTo(sx, c.y - c.radius * 0.5);
      for (let j = 1; j <= 4; j++) {
        ctx.lineTo(sx + Math.sin(T() * 4 + j + i) * 6, c.y - c.radius * 0.5 - j * 12);
      }
      ctx.stroke();
    }
  }

  function drawParticle(ctx, p) {
    const a = p.life / p.maxLife;
    ctx.globalAlpha = a;
    if (p.emoji) {
      ctx.font = `${p.size * 2.5}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(p.emoji, p.x, p.y);
    } else {
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 1;
      ctx.strokeRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawComicBurst(ctx, b) {
    const a = b.life / b.maxLife;
    const scale = b.scale * (0.8 + a * 0.4);
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.rotation);
    ctx.globalAlpha = a;
    ctx.scale(scale, scale);

    // Star burst — flat yellow
    ctx.fillStyle = '#ffeb3b';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? 40 : 28;
      const px = Math.cos(ang) * r;
      const py = Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.font = `bold ${b.fontSize || 20}px Impact, system-ui`;
    ctx.fillStyle = b.color || '#c62828';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 4;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText(b.text, 0, 0);
    ctx.fillText(b.text, 0, 0);
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawFloatingText(ctx, t) {
    const a = t.life / t.maxLife;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `bold ${20 * t.scale}px Impact, system-ui`;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 4;
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
    ctx.restore();
  }

  return {
    drawRoom, drawFurniture, drawFan, drawBean,
    drawGuest, drawDog, drawPlayer, drawGasCloud,
    drawParticle, drawComicBurst, drawFloatingText,
  };
})();
