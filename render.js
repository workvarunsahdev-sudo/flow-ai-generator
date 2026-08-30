/**
 * Polished canvas renderer — ballroom art, comic characters, stink FX.
 */
const Renderer = (() => {
  const T = () => performance.now() / 1000;

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function shadow(ctx, x, y, rx, ry) {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(x, y + 4, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawRoom(ctx, W, H) {
    const t = T();

    // Wall gradient
    const wall = ctx.createLinearGradient(0, 0, 0, H * 0.55);
    wall.addColorStop(0, '#4a1942');
    wall.addColorStop(0.5, '#6b2d5b');
    wall.addColorStop(1, '#3d1f4a');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, W, H * 0.55);

    // Wallpaper pattern
    ctx.strokeStyle = 'rgba(255,215,0,0.06)';
    ctx.lineWidth = 1;
    for (let y = 20; y < H * 0.55; y += 28) {
      for (let x = 14; x < W; x += 28) {
        ctx.beginPath();
        ctx.arc(x + ((y / 28) % 2) * 14, y, 4, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Wainscoting
    ctx.fillStyle = '#2a1530';
    ctx.fillRect(0, H * 0.48, W, H * 0.07);
    ctx.fillStyle = 'rgba(255,215,0,0.15)';
    ctx.fillRect(0, H * 0.48, W, 3);

    // Marble floor
    const floorY = H * 0.55;
    const floor = ctx.createLinearGradient(0, floorY, 0, H);
    floor.addColorStop(0, '#1a2838');
    floor.addColorStop(1, '#0f1820');
    ctx.fillStyle = floor;
    ctx.fillRect(0, floorY, W, H - floorY);

    const tile = 48;
    for (let y = floorY; y < H; y += tile) {
      for (let x = 0; x < W; x += tile) {
        const alt = ((x / tile) + (y / tile)) % 2;
        ctx.fillStyle = alt ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
        ctx.fillRect(x, y, tile, tile);
        ctx.strokeStyle = 'rgba(255,255,255,0.03)';
        ctx.strokeRect(x, y, tile, tile);
      }
    }

    // Chandelier glow
    const cx = W / 2, cy = 55;
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 120);
    glow.addColorStop(0, 'rgba(255,220,100,0.35)');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, 200);

    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, cy - 15);
    ctx.stroke();

    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI + 0.2;
      const lx = cx + Math.cos(a) * 35;
      const ly = cy + Math.sin(a) * 8;
      ctx.fillStyle = '#ffd700';
      ctx.beginPath();
      ctx.arc(lx, ly, 5 + Math.sin(t * 3 + i) * 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,200,0.6)';
      ctx.beginPath();
      ctx.arc(lx, ly + 12, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Vignette
    const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, H * 0.75);
    vig.addColorStop(0, 'transparent');
    vig.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  }

  function drawFurniture(ctx, f) {
    ctx.save();
    ctx.translate(f.x + f.w / 2, f.y + f.h / 2);
    ctx.rotate(f.angle);
    shadow(ctx, 0, f.h / 2 - 2, f.w * 0.4, 6);

    if (f.type === 'table') {
      ctx.fillStyle = '#5c3d2e';
      roundRect(ctx, -f.w / 2, -f.h / 2, f.w, f.h, 4);
      ctx.fill();
      ctx.fillStyle = '#f5f0e8';
      roundRect(ctx, -f.w / 2 + 4, -f.h / 2 - 8, f.w - 8, f.h + 4, 3);
      ctx.fill();
      // Wine glasses
      ctx.fillStyle = 'rgba(200,50,50,0.5)';
      ctx.beginPath();
      ctx.arc(-f.w / 4, -f.h / 2 - 2, 4, 0, Math.PI * 2);
      ctx.arc(f.w / 4, -f.h / 2 - 2, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (f.type === 'sofa') {
      ctx.fillStyle = '#6b1d3a';
      roundRect(ctx, -f.w / 2, -f.h / 2, f.w, f.h, 10);
      ctx.fill();
      ctx.fillStyle = '#8b2d4a';
      roundRect(ctx, -f.w / 2 + 6, -f.h / 2 + 6, f.w - 12, f.h * 0.5, 6);
      ctx.fill();
      ctx.fillStyle = '#ffd700';
      ctx.fillRect(-f.w / 2 + 4, -f.h / 2 + 2, f.w - 8, 3);
    } else if (f.type === 'buffet') {
      ctx.fillStyle = '#4a3520';
      roundRect(ctx, -f.w / 2, -f.h / 2, f.w, f.h, 3);
      ctx.fill();
      ctx.font = '16px serif';
      ctx.fillText('🫘🫘🫘', -f.w / 3, 4);
    } else if (f.type === 'plant') {
      ctx.fillStyle = '#3d2817';
      ctx.fillRect(-8, 0, 16, f.h / 2);
      const g = ctx.createRadialGradient(0, -10, 0, 0, -10, 22);
      g.addColorStop(0, '#5dde6a');
      g.addColorStop(1, '#1a6b2e');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, -12, 20, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFan(ctx, f) {
    ctx.save();
    ctx.translate(f.x, f.y);
    if (f.knocked) ctx.rotate(f.wobble * Math.sin(T() * 12));

    shadow(ctx, 0, 18, 14, 4);
    ctx.fillStyle = '#555';
    ctx.fillRect(-4, 0, 8, 22);
    ctx.fillStyle = '#888';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.rotate(f.knocked ? f.spin : T() * 2);
    for (let i = 0; i < 3; i++) {
      ctx.rotate((Math.PI * 2) / 3);
      const blade = ctx.createLinearGradient(0, -22, 0, 0);
      blade.addColorStop(0, f.knocked ? '#ff8ec8' : '#ccc');
      blade.addColorStop(1, '#666');
      ctx.fillStyle = blade;
      ctx.beginPath();
      ctx.ellipse(0, -16, 7, 20, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
  }

  function drawBean(ctx, b) {
    if (b.collected) return;
    const bob = Math.sin(b.bob) * 4;
    const pulse = 1 + Math.sin(b.bob * 2) * 0.08;
    ctx.save();
    ctx.translate(b.x, b.y + bob);
    shadow(ctx, 0, 8, 10, 3);

    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 18 * pulse);
    glow.addColorStop(0, 'rgba(127,255,92,0.4)');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 18 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#6b3a1f';
    ctx.beginPath();
    ctx.ellipse(0, 0, 9 * pulse, 11 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9b5c2e';
    ctx.beginPath();
    ctx.ellipse(-2, -2, 4, 5, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = 'bold 14px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('🫘', 0, -16);
    ctx.restore();
  }

  function drawGuest(ctx, g) {
    ctx.save();
    ctx.translate(g.x, g.y);
    const wobble = Math.sin(g.wobble) * 2;
    ctx.translate(0, wobble);
    shadow(ctx, 0, g.radius + 2, g.radius * 0.8, 5);

    // Legs
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-6, g.radius - 4);
    ctx.lineTo(-8, g.radius + 8);
    ctx.moveTo(6, g.radius - 4);
    ctx.lineTo(8, g.radius + 8);
    ctx.stroke();

    // Body / suit
    const suit = ctx.createLinearGradient(-g.radius, 0, g.radius, 0);
    suit.addColorStop(0, g.suitDark || '#1a2a5a');
    suit.addColorStop(0.5, g.suitLight || '#2a4080');
    suit.addColorStop(1, g.suitDark || '#1a2a5a');
    ctx.fillStyle = suit;
    ctx.beginPath();
    ctx.ellipse(0, 0, g.radius, g.radius * 1.15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bow tie
    ctx.fillStyle = '#cc1133';
    ctx.beginPath();
    ctx.ellipse(g.facing * 2, -2, 6, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head
    const hx = g.facing * 10;
    ctx.fillStyle = '#ffdbac';
    ctx.beginPath();
    ctx.arc(hx, -g.radius - 10, 13, 0, Math.PI * 2);
    ctx.fill();

    // Hair
    ctx.fillStyle = g.hairColor || '#3d2314';
    ctx.beginPath();
    ctx.arc(hx, -g.radius - 16, 11, Math.PI, Math.PI * 2);
    ctx.fill();

    // Face expression
    const eyeY = -g.radius - 12;
    ctx.fillStyle = '#222';
    if (g.state === 'flee') {
      // Wide terrified eyes
      ctx.font = 'bold 14px system-ui';
      ctx.fillText('😱', hx - 8, eyeY - 4);
    } else if (g.state === 'sniff' || g.gasExposure > 20) {
      ctx.font = '12px system-ui';
      ctx.fillText(g.gasExposure > 50 ? '🤢' : '👃', hx - 6, eyeY - 6);
    } else {
      ctx.beginPath();
      ctx.arc(hx - 4, eyeY, 2.5, 0, Math.PI * 2);
      ctx.arc(hx + 4, eyeY, 2.5, 0, Math.PI * 2);
      ctx.fill();
      // monocle for fancy guests
      if (g.fancy) {
        ctx.strokeStyle = '#ffd700';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(hx + 5, eyeY, 4, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Speech bubble
    if (g.bubbleText && g.bubbleTimer > 0) {
      ctx.font = 'bold 11px system-ui';
      const tw = ctx.measureText(g.bubbleText).width + 14;
      const bx = g.facing * 25;
      const by = -g.radius - 38;
      ctx.fillStyle = '#fff';
      roundRect(ctx, bx - tw / 2, by - 14, tw, 20, 8);
      ctx.fill();
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#111';
      ctx.textAlign = 'center';
      ctx.fillText(g.bubbleText, bx, by);
      ctx.beginPath();
      ctx.moveTo(bx, by + 6);
      ctx.lineTo(bx - 4, by + 14);
      ctx.lineTo(bx + 2, by + 6);
      ctx.fill();
    }

    // Suspicion meter
    if (g.suspicion > 8) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      roundRect(ctx, -18, g.radius + 8, 36, 6, 3);
      ctx.fill();
      ctx.fillStyle = `hsl(${120 - g.suspicion * 1.2}, 90%, 50%)`;
      roundRect(ctx, -18, g.radius + 8, 36 * (g.suspicion / 100), 6, 3);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawDog(ctx, d) {
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(d.angle);
    shadow(ctx, 0, 10, 14, 4);

    const body = ctx.createLinearGradient(-d.radius, 0, d.radius, 0);
    body.addColorStop(0, '#8b6914');
    body.addColorStop(0.5, '#c49a3c');
    body.addColorStop(1, '#8b6914');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, 0, d.radius, d.radius * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#c49a3c';
    ctx.beginPath();
    ctx.arc(d.radius, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6b4a10';
    ctx.beginPath();
    ctx.ellipse(d.radius + 2, -7, 5, 9, 0.3, 0, Math.PI * 2);
    ctx.ellipse(d.radius + 2, 7, 5, 9, -0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(d.radius + 9, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();

    if (d.state === 'track') {
      ctx.font = '14px system-ui';
      ctx.fillText('👃💨', -8, -18);
    }
    ctx.restore();
  }

  function drawPlayer(ctx, p, tacoMode, aimAngle) {
    ctx.save();
    ctx.translate(p.x, p.y);
    shadow(ctx, 0, p.radius + 4, p.radius, 6);

    // Aim indicator
    if (aimAngle !== null) {
      ctx.strokeStyle = 'rgba(127,255,92,0.35)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(aimAngle) * 60, Math.sin(aimAngle) * 60);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.rotate(p.angle);

    // Butt (back) — inflates when charging
    const butt = 10 + p.buttInflate * 16;
    const buttGrad = ctx.createRadialGradient(-p.radius, 0, 0, -p.radius, 0, butt);
    buttGrad.addColorStop(0, tacoMode ? '#ffaa00' : '#6bcf4a');
    buttGrad.addColorStop(1, tacoMode ? '#ff6600' : '#3d8a2a');
    ctx.fillStyle = buttGrad;
    ctx.beginPath();
    ctx.ellipse(-p.radius + 2, 0, butt * 0.85, butt, 0, 0, Math.PI * 2);
    ctx.fill();

    if (p.buttInflate > 0.4) {
      ctx.font = `${12 + p.buttInflate * 14}px system-ui`;
      ctx.fillText('💨', -p.radius - butt * 0.5, -butt * 0.6);
    }

    // Body
    const bod = ctx.createRadialGradient(-4, -4, 0, 0, 0, p.radius);
    bod.addColorStop(0, tacoMode ? '#ff8844' : '#9aff6a');
    bod.addColorStop(0.7, tacoMode ? '#cc4400' : '#5cb83a');
    bod.addColorStop(1, tacoMode ? '#992200' : '#2d7a1a');
    ctx.fillStyle = bod;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.radius, p.radius * 1.12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bean suit pattern
    if (!tacoMode) {
      ctx.fillStyle = 'rgba(107,58,31,0.5)';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.ellipse(i * 8, i * 4, 4, 5, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.rotate(-p.angle);

    // Head
    ctx.fillStyle = '#ffdbac';
    ctx.beginPath();
    ctx.arc(0, -6, 15, 0, Math.PI * 2);
    ctx.fill();

    // Cheeks inflate when charging
    const cheek = 4 + p.buttInflate * 6;
    ctx.fillStyle = '#ff9999';
    ctx.beginPath();
    ctx.ellipse(-10, 0, cheek, cheek * 0.7, 0, 0, Math.PI * 2);
    ctx.ellipse(10, 0, cheek, cheek * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes — mischievous
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.ellipse(-5, -8, 3.5, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(5, -8, 3.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-4, -9, 1.2, 0, Math.PI * 2);
    ctx.arc(6, -9, 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Grin
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -2, 7, 0.15, Math.PI - 0.15);
    ctx.stroke();

    if (tacoMode) {
      ctx.font = '20px system-ui';
      ctx.fillText('🌮', 0, -28);
    }

    // Hero cape
    if (!tacoMode) {
      ctx.fillStyle = 'rgba(127,255,92,0.3)';
      ctx.beginPath();
      ctx.moveTo(-8, 4);
      ctx.quadraticCurveTo(-20, 20 + Math.sin(T() * 8) * 4, -14, 30);
      ctx.lineTo(14, 30);
      ctx.quadraticCurveTo(20, 20 + Math.sin(T() * 8 + 1) * 4, 8, 4);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawGasCloud(ctx, c) {
    const alpha = (c.life / c.maxLife) * 0.65;
    const wisp = Math.sin(T() * 4 + c.x) * 0.1;

    for (let layer = 0; layer < 3; layer++) {
      const r = c.radius * (1 - layer * 0.2);
      const grad = ctx.createRadialGradient(
        c.x + wisp * 10, c.y, 0,
        c.x, c.y, r
      );
      if (c.rainbow) {
        const hue = (T() * 80 + layer * 60 + c.x) % 360;
        grad.addColorStop(0, `hsla(${hue}, 85%, 55%, ${alpha})`);
        grad.addColorStop(0.5, `hsla(${hue + 40}, 70%, 45%, ${alpha * 0.5})`);
      } else {
        grad.addColorStop(0, `hsla(${55 + layer * 10}, 75%, ${42 + layer * 8}%, ${alpha})`);
        grad.addColorStop(0.6, `hsla(45, 60%, 35%, ${alpha * 0.4})`);
      }
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(c.x + layer * 3, c.y - layer * 2, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Stink lines
    ctx.strokeStyle = `rgba(80,120,40,${alpha * 0.6})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const a = T() * 2 + i * 1.5;
      ctx.beginPath();
      ctx.moveTo(c.x + Math.cos(a) * c.radius * 0.5, c.y + Math.sin(a) * c.radius * 0.5);
      ctx.quadraticCurveTo(
        c.x + Math.cos(a) * c.radius * 0.9, c.y + Math.sin(a) * c.radius * 0.9 - 10,
        c.x + Math.cos(a + 0.3) * c.radius * 1.1, c.y + Math.sin(a + 0.3) * c.radius * 1.1 - 20
      );
      ctx.stroke();
    }
  }

  function drawParticle(ctx, p) {
    const a = p.life / p.maxLife;
    ctx.globalAlpha = a;
    if (p.emoji) {
      ctx.font = `${p.size * 2}px system-ui`;
      ctx.textAlign = 'center';
      ctx.fillText(p.emoji, p.x, p.y);
    } else {
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
      g.addColorStop(0, p.color);
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawComicBurst(ctx, b) {
    const a = b.life / b.maxLife;
    const scale = b.scale * (1 + (1 - a) * 0.3);
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.rotation);
    ctx.globalAlpha = a;
    ctx.scale(scale, scale);

    // Star burst background
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const r = i % 2 === 0 ? 38 : 26;
      const px = Math.cos(ang) * r;
      const py = Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.font = `bold ${b.fontSize || 18}px Impact, system-ui, sans-serif`;
    ctx.fillStyle = b.color || '#e63946';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.text, 0, 0);
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawFloatingText(ctx, t) {
    const a = t.life / t.maxLife;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `bold ${18 * t.scale}px Impact, system-ui, sans-serif`;
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 3;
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
