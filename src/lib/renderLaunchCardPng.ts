import { getSafeExternalHref } from './urlUtils';
import { ProductLaunch } from '../types/launch';

interface CardAssets {
  previewImage?: HTMLImageElement | null;
  faviconImage?: HTMLImageElement | null;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/);
  if (words.length >= 2) {
    return `${words[0][0] ?? ''}${words[1][0] ?? ''}`.toUpperCase();
  }
  const clean = name.replace(/[^a-zA-Z0-9]/g, '');
  if (clean.length >= 2) {
    const caps = clean.match(/[A-Z]/g);
    if (caps && caps.length >= 2) return `${caps[0]}${caps[1]}`;
    return clean.slice(0, 2).toUpperCase();
  }
  return clean.slice(0, 1).toUpperCase() || 'SR';
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function extractDomain(rawUrl: string): string | null {
  const safe = getSafeExternalHref(rawUrl);
  if (safe === '#') return null;
  try {
    const parsed = new URL(safe);
    if (!parsed.hostname || !parsed.hostname.includes('.')) return null;
    return parsed.hostname.toLowerCase();
  } catch {
    return null;
  }
}

function loadCorsImage(
  src: string,
  useAnonymousCors: boolean
): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (useAnonymousCors) {
      img.crossOrigin = 'anonymous';
    }
    const timer = window.setTimeout(() => {
      cleanup();
      resolve(null);
    }, 8000);

    const cleanup = () => {
      window.clearTimeout(timer);
      img.onload = null;
      img.onerror = null;
    };

    img.onload = () => {
      cleanup();
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        resolve(img);
      } else {
        resolve(null);
      }
    };

    img.onerror = () => {
      cleanup();
      resolve(null);
    };

    img.src = src;
  });
}

function drawPreviewBackdrop(
  ctx: CanvasRenderingContext2D,
  previewImg: HTMLImageElement,
  cardX: number,
  cardY: number,
  cardW: number,
  cardH: number
) {
  const previewW = Math.round(cardW * 0.56);
  const previewH = cardH;
  const previewX = cardX + cardW - previewW;
  const previewY = cardY;

  const offscreen = document.createElement('canvas');
  offscreen.width = previewW;
  offscreen.height = previewH;
  const octx = offscreen.getContext('2d');
  if (!octx) return;

  // Scale screenshot to cover the right region, aligned to top
  const scale = Math.max(
    previewW / previewImg.naturalWidth,
    previewH / previewImg.naturalHeight
  );
  const drawW = previewImg.naturalWidth * scale;
  const drawH = previewImg.naturalHeight * scale;
  const drawX = (previewW - drawW) / 2;
  const drawY = 0;

  octx.drawImage(previewImg, drawX, drawY, drawW, drawH);

  // Soft left fade mask matching the leaderboard cards (transparent -> opaque right 62%)
  octx.globalCompositeOperation = 'destination-in';
  const maskGrad = octx.createLinearGradient(0, 0, previewW, 0);
  maskGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  maskGrad.addColorStop(0.38, 'rgba(0, 0, 0, 1)');
  maskGrad.addColorStop(1, 'rgba(0, 0, 0, 1)');
  octx.fillStyle = maskGrad;
  octx.fillRect(0, 0, previewW, previewH);

  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 16);
  ctx.clip();
  ctx.globalAlpha = 0.25;
  ctx.drawImage(offscreen, previewX, previewY);
  ctx.restore();
}

export function drawLaunchCardToCanvas(
  canvas: HTMLCanvasElement,
  launch: ProductLaunch,
  assets: CardAssets = {}
): void {
  const width = 1200;
  const height = 630;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Deep obsidian canvas
  ctx.fillStyle = '#07080a';
  ctx.fillRect(0, 0, width, height);

  // Subtle dot grid texture
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  for (let gx = 24; gx < width; gx += 28) {
    for (let gy = 24; gy < height; gy += 28) {
      ctx.fillRect(gx, gy, 1.5, 1.5);
    }
  }

  const isHero = launch.tier === 'hero';
  const isFeatured = launch.tier === 'featured';

  // Top radial glow (#d1fe17 or amber)
  const glowColor = isFeatured
    ? 'rgba(245, 158, 11, 0.14)'
    : 'rgba(209, 254, 23, 0.12)';
  const radial = ctx.createRadialGradient(280, 60, 20, 280, 60, 680);
  radial.addColorStop(0, glowColor);
  radial.addColorStop(1, 'rgba(7, 8, 10, 0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, width, height);

  // Matte dark card surface
  const pad = 52;
  const cardW = width - pad * 2;
  const cardH = height - pad * 2;

  drawRoundedRect(ctx, pad, pad, cardW, cardH, 16);
  ctx.fillStyle = 'rgba(9, 9, 11, 0.94)';
  ctx.fill();

  // Website preview screenshot backdrop on full right side at 25% opacity
  if (assets.previewImage) {
    drawPreviewBackdrop(ctx, assets.previewImage, pad, pad, cardW, cardH);
  }

  // Card border stroke (drawn above clipped preview)
  drawRoundedRect(ctx, pad, pad, cardW, cardH, 16);
  ctx.lineWidth = 2;
  ctx.strokeStyle = isHero
    ? 'rgba(209, 254, 23, 0.55)'
    : isFeatured
      ? 'rgba(245, 158, 11, 0.5)'
      : 'rgba(39, 39, 42, 0.95)';
  ctx.stroke();

  // Top accent bar inside card
  ctx.fillStyle = isFeatured ? '#f59e0b' : '#d1fe17';
  ctx.fillRect(pad + 2, pad, cardW - 4, 4);

  // Header row: JUST SHIPPED — DEC 2026 SPRINT + Tier badge
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillStyle = '#d1fe17';
  ctx.fillText('JUST SHIPPED — DEC 2026 SPRINT', pad + 44, pad + 62);

  const tierText = isHero
    ? 'HERO BOOSTER'
    : isFeatured
      ? 'FEATURED'
      : 'SHIPPED';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  const tierWidth = ctx.measureText(tierText).width;
  const badgeW = tierWidth + 32;
  const badgeX = pad + cardW - 44 - badgeW;
  const badgeY = pad + 34;

  drawRoundedRect(ctx, badgeX, badgeY, badgeW, 38, 6);
  ctx.fillStyle = isFeatured
    ? 'rgba(245, 158, 11, 0.14)'
    : 'rgba(209, 254, 23, 0.14)';
  ctx.fill();
  ctx.strokeStyle = isFeatured
    ? 'rgba(245, 158, 11, 0.45)'
    : 'rgba(209, 254, 23, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = isFeatured ? '#fbbf24' : '#d1fe17';
  ctx.fillText(tierText, badgeX + 16, badgeY + 25);

  // App icon tile (larger borderless website favicon when loaded, 2-letter abbreviation fallback)
  const iconX = pad + 44;
  const iconY = pad + 110;
  const iconSize = 96;

  if (assets.faviconImage) {
    const scale = Math.min(
      iconSize / assets.faviconImage.naturalWidth,
      iconSize / assets.faviconImage.naturalHeight
    );
    const fw = assets.faviconImage.naturalWidth * scale;
    const fh = assets.faviconImage.naturalHeight * scale;
    const fx = iconX + (iconSize - fw) / 2;
    const fy = iconY + (iconSize - fh) / 2;

    ctx.save();
    drawRoundedRect(ctx, iconX, iconY, iconSize, iconSize, 16);
    ctx.clip();
    ctx.drawImage(assets.faviconImage, fx, fy, fw, fh);
    ctx.restore();
  } else {
    drawRoundedRect(ctx, iconX, iconY, iconSize, iconSize, 14);
    ctx.fillStyle = isFeatured
      ? 'rgba(245, 158, 11, 0.12)'
      : 'rgba(209, 254, 23, 0.12)';
    ctx.fill();
    ctx.strokeStyle = isFeatured
      ? 'rgba(245, 158, 11, 0.4)'
      : 'rgba(209, 254, 23, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const initials = getInitials(launch.name);
    ctx.font = '800 32px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = isFeatured ? '#fbbf24' : '#d1fe17';
    const initW = ctx.measureText(initials).width;
    ctx.fillText(initials, iconX + (iconSize - initW) / 2, iconY + 60);
  }

  // App Name & Meta
  const textX = iconX + iconSize + 28;
  ctx.font = '800 44px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(launch.name, textX, iconY + 46, cardW - 232);

  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.fillStyle = '#a1a1aa';
  ctx.fillText(
    `${launch.category.toUpperCase()}  //  ${launch.maker_handle}`,
    textX,
    iconY + 84
  );

  // Tagline
  ctx.font = '400 27px "DM Sans", system-ui, sans-serif';
  ctx.fillStyle = '#e4e4e7';
  const lines = wrapLines(ctx, launch.tagline, cardW - 88, 3);
  lines.forEach((line, idx) => {
    ctx.fillText(line, pad + 44, pad + 272 + idx * 42);
  });

  // Footer divider
  const footerY = pad + cardH - 84;
  ctx.beginPath();
  ctx.moveTo(pad + 44, footerY);
  ctx.lineTo(pad + cardW - 44, footerY);
  ctx.strokeStyle = 'rgba(39, 39, 42, 0.9)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Brand + Domain URL
  const displayDomain = launch.url.replace(/^https?:\/\//, '').replace(/\/$/, '');
  ctx.font = '600 19px "JetBrains Mono", monospace';
  ctx.fillStyle = '#a1a1aa';
  ctx.fillText(
    `SHIPRADAR.APP  ·  ${displayDomain}`,
    pad + 44,
    footerY + 48,
    cardW - 320
  );

  // Upvote button stamp
  const voteLabel = `▲ ${launch.upvotes}`;
  ctx.font = '700 22px "JetBrains Mono", monospace';
  const voteW = ctx.measureText(voteLabel).width + 44;
  const voteX = pad + cardW - 44 - voteW;
  const voteY = footerY + 18;

  drawRoundedRect(ctx, voteX, voteY, voteW, 44, 8);
  ctx.fillStyle = 'rgba(209, 254, 23, 0.14)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(209, 254, 23, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#d1fe17';
  ctx.fillText(voteLabel, voteX + 22, voteY + 30);
}

export function renderLaunchCardWithAssets(
  canvas: HTMLCanvasElement,
  launch: ProductLaunch
): () => void {
  let cancelled = false;
  const assets: CardAssets = {};

  // Draw immediately with monogram so modal opens instantaneously
  drawLaunchCardToCanvas(canvas, launch, assets);

  const safeUrl = getSafeExternalHref(launch.url);
  const domain = extractDomain(launch.url);

  if (safeUrl !== '#') {
    const previewSrc = `https://image.thum.io/get/width/900/crop/520/noanimate/${safeUrl}`;
    void loadCorsImage(previewSrc, true).then((img) => {
      if (cancelled || !img) return;
      assets.previewImage = img;
      drawLaunchCardToCanvas(canvas, launch, assets);
    });
  }

  if (domain) {
    const proxySrc = `/api/favicon?domain=${encodeURIComponent(domain)}`;
    void loadCorsImage(proxySrc, false).then(async (img) => {
      if (cancelled) return;
      if (img) {
        assets.faviconImage = img;
        drawLaunchCardToCanvas(canvas, launch, assets);
        return;
      }
      // Fallback to CORS-enabled icon.horse if same-origin proxy unavailable
      const fallbackSrc = `https://icon.horse/icon/${encodeURIComponent(domain)}`;
      const fallbackImg = await loadCorsImage(fallbackSrc, true);
      if (cancelled || !fallbackImg) return;
      assets.faviconImage = fallbackImg;
      drawLaunchCardToCanvas(canvas, launch, assets);
    });
  }

  return () => {
    cancelled = true;
  };
}
