import { getSafeExternalHref } from './urlUtils';
import { ProductLaunch } from '../types/launch';

export type ShareCardThemeId = 'obsidian' | 'alabaster' | 'amber' | 'slate';
export type ShareCardDesignId = 'preview' | 'spotlight' | 'radar';

export interface ShareCardStyleOptions {
  theme: ShareCardThemeId;
  design: ShareCardDesignId;
  showPreview: boolean;
}

export interface ShareCardAssets {
  previewImage?: HTMLImageElement | null;
  faviconImage?: HTMLImageElement | null;
}

export const FREE_CARD_THEMES: {
  id: Extract<ShareCardThemeId, 'obsidian' | 'alabaster'>;
  label: string;
  swatchClass: string;
}[] = [
  { id: 'obsidian', label: 'Dark Mode', swatchClass: 'bg-[#09090b] border-zinc-500' },
  { id: 'alabaster', label: 'Light Mode', swatchClass: 'bg-white border-zinc-300' },
];

export const SHARE_CARD_THEMES: {
  id: ShareCardThemeId;
  label: string;
  swatchClass: string;
}[] = [
  { id: 'obsidian', label: 'Obsidian Volt', swatchClass: 'bg-[#09090b] border-[#d1fe17]' },
  { id: 'alabaster', label: 'Alabaster Light', swatchClass: 'bg-[#f8fafc] border-[#4d6400]' },
  { id: 'amber', label: 'Solar Amber', swatchClass: 'bg-[#100b05] border-amber-400' },
  { id: 'slate', label: 'Steel Radar', swatchClass: 'bg-[#09111e] border-sky-400' },
];

export const SHARE_CARD_DESIGNS: {
  id: ShareCardDesignId;
  label: string;
}[] = [
  { id: 'preview', label: 'Clean Preview' },
  { id: 'spotlight', label: 'Spotlight Halo' },
  { id: 'radar', label: 'Radar Grid' },
];

interface ThemePalette {
  bg: string;
  glow: string;
  glowSecondary: string;
  accent: string;
  eyebrow: string;
  title: string;
  body: string;
  muted: string;
  divider: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  dot: string;
  grid: string;
}

function getThemePalette(
  themeId: ShareCardThemeId,
  tier: ProductLaunch['tier'],
  isPaid: boolean
): ThemePalette {
  if (!isPaid) {
    if (themeId === 'alabaster') {
      return {
        bg: '#ffffff',
        glow: 'rgba(0, 0, 0, 0)',
        glowSecondary: 'rgba(0, 0, 0, 0)',
        accent: '#09090b',
        eyebrow: '#71717a',
        title: '#09090b',
        body: '#27272a',
        muted: '#52525b',
        divider: 'rgba(228, 228, 231, 0.9)',
        badgeBg: 'rgba(9, 9, 11, 0.06)',
        badgeBorder: 'transparent',
        badgeText: '#18181b',
        dot: 'rgba(9, 9, 11, 0.04)',
        grid: 'rgba(9, 9, 11, 0.04)',
      };
    }
    return {
      bg: '#09090b',
      glow: 'rgba(0, 0, 0, 0)',
      glowSecondary: 'rgba(0, 0, 0, 0)',
      accent: '#ffffff',
      eyebrow: '#a1a1aa',
      title: '#ffffff',
      body: '#e4e4e7',
      muted: '#a1a1aa',
      divider: 'rgba(63, 63, 70, 0.55)',
      badgeBg: 'rgba(255, 255, 255, 0.08)',
      badgeBorder: 'transparent',
      badgeText: '#f4f4f5',
      dot: 'rgba(255, 255, 255, 0.04)',
      grid: 'rgba(255, 255, 255, 0.04)',
    };
  }

  switch (themeId) {
    case 'alabaster':
      return {
        bg: '#f8fafc',
        glow:
          tier === 'featured'
            ? 'rgba(245, 158, 11, 0.22)'
            : 'rgba(163, 230, 53, 0.28)',
        glowSecondary: 'rgba(9, 9, 11, 0.04)',
        accent: tier === 'featured' ? '#d97706' : '#4d6400',
        eyebrow: tier === 'featured' ? '#b45309' : '#4d6400',
        title: '#09090b',
        body: '#27272a',
        muted: '#52525b',
        divider: 'rgba(212, 212, 216, 0.9)',
        badgeBg:
          tier === 'featured'
            ? 'rgba(245, 158, 11, 0.16)'
            : 'rgba(209, 254, 23, 0.45)',
        badgeBorder:
          tier === 'featured'
            ? 'rgba(217, 119, 6, 0.45)'
            : 'rgba(77, 100, 0, 0.45)',
        badgeText: tier === 'featured' ? '#92400e' : '#2e3c00',
        dot: 'rgba(9, 9, 11, 0.07)',
        grid: 'rgba(9, 9, 11, 0.06)',
      };
    case 'amber':
      return {
        bg: '#100b05',
        glow: 'rgba(245, 158, 11, 0.22)',
        glowSecondary: 'rgba(251, 191, 36, 0.12)',
        accent: '#f59e0b',
        eyebrow: '#fbbf24',
        title: '#fffbeb',
        body: '#f5e6c8',
        muted: '#c8b08a',
        divider: 'rgba(245, 158, 11, 0.24)',
        badgeBg: 'rgba(245, 158, 11, 0.16)',
        badgeBorder: 'rgba(251, 191, 36, 0.5)',
        badgeText: '#fbbf24',
        dot: 'rgba(251, 191, 36, 0.08)',
        grid: 'rgba(251, 191, 36, 0.07)',
      };
    case 'slate':
      return {
        bg: '#09111e',
        glow: 'rgba(56, 189, 248, 0.18)',
        glowSecondary: 'rgba(209, 254, 23, 0.10)',
        accent: '#38bdf8',
        eyebrow: '#7dd3fc',
        title: '#f8fafc',
        body: '#cbd5e1',
        muted: '#94a3b8',
        divider: 'rgba(71, 85, 105, 0.55)',
        badgeBg: 'rgba(56, 189, 248, 0.14)',
        badgeBorder: 'rgba(56, 189, 248, 0.48)',
        badgeText: '#7dd3fc',
        dot: 'rgba(148, 163, 184, 0.09)',
        grid: 'rgba(56, 189, 248, 0.08)',
      };
    case 'obsidian':
    default:
      return {
        bg: '#09090b',
        glow:
          tier === 'featured'
            ? 'rgba(245, 158, 11, 0.16)'
            : 'rgba(209, 254, 23, 0.14)',
        glowSecondary: 'rgba(209, 254, 23, 0.08)',
        accent: tier === 'featured' ? '#f59e0b' : '#d1fe17',
        eyebrow: tier === 'featured' ? '#fbbf24' : '#d1fe17',
        title: '#ffffff',
        body: '#e4e4e7',
        muted: '#a1a1aa',
        divider: 'rgba(63, 63, 70, 0.75)',
        badgeBg:
          tier === 'featured'
            ? 'rgba(245, 158, 11, 0.14)'
            : 'rgba(209, 254, 23, 0.14)',
        badgeBorder:
          tier === 'featured'
            ? 'rgba(245, 158, 11, 0.48)'
            : 'rgba(209, 254, 23, 0.5)',
        badgeText: tier === 'featured' ? '#fbbf24' : '#d1fe17',
        dot: 'rgba(255, 255, 255, 0.06)',
        grid: 'rgba(209, 254, 23, 0.06)',
      };
  }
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
  width: number,
  height: number
) {
  const previewW = Math.round(width * 0.56);
  const previewH = height;
  const previewX = width - previewW;
  const previewY = 0;

  const offscreen = document.createElement('canvas');
  offscreen.width = previewW;
  offscreen.height = previewH;
  const octx = offscreen.getContext('2d');
  if (!octx) return;

  const scale = Math.max(
    previewW / previewImg.naturalWidth,
    previewH / previewImg.naturalHeight
  );
  const drawW = previewImg.naturalWidth * scale;
  const drawH = previewImg.naturalHeight * scale;
  const drawX = (previewW - drawW) / 2;
  const drawY = 0;

  octx.drawImage(previewImg, drawX, drawY, drawW, drawH);

  // Soft left fade mask matching the leaderboard cards
  octx.globalCompositeOperation = 'destination-in';
  const maskGrad = octx.createLinearGradient(0, 0, previewW, 0);
  maskGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  maskGrad.addColorStop(0.38, 'rgba(0, 0, 0, 1)');
  maskGrad.addColorStop(1, 'rgba(0, 0, 0, 1)');
  octx.fillStyle = maskGrad;
  octx.fillRect(0, 0, previewW, previewH);

  ctx.save();
  ctx.globalAlpha = 0.25;
  ctx.drawImage(offscreen, previewX, previewY);
  ctx.restore();
}

export function drawLaunchCardToCanvas(
  canvas: HTMLCanvasElement,
  launch: ProductLaunch,
  assets: ShareCardAssets = {},
  style: ShareCardStyleOptions = {
    theme: 'obsidian',
    design: 'preview',
    showPreview: true,
  }
): void {
  const width = 1200;
  const height = 630;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const isPaid = launch.tier === 'featured' || launch.tier === 'hero';
  const freeSafeTheme: ShareCardThemeId =
    style.theme === 'alabaster' ? 'alabaster' : 'obsidian';
  const activeStyle: ShareCardStyleOptions = isPaid
    ? style
    : { theme: freeSafeTheme, design: 'preview', showPreview: true };

  const palette = getThemePalette(activeStyle.theme, launch.tier, isPaid);

  // Full-bleed single card background (no outer frame or double border)
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, width, height);

  // Design pattern layer
  if (activeStyle.design === 'radar') {
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    for (let gx = 0; gx <= width; gx += 48) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, height);
      ctx.stroke();
    }
    for (let gy = 0; gy <= height; gy += 48) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(width, gy);
      ctx.stroke();
    }

    // Radar sweep rings on upper-right
    ctx.strokeStyle = palette.badgeBorder;
    ctx.globalAlpha = 0.25;
    for (const radius of [160, 280, 400]) {
      ctx.beginPath();
      ctx.arc(width - 140, 140, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = palette.dot;
    for (let gx = 28; gx < width; gx += 28) {
      for (let gy = 28; gy < height; gy += 28) {
        ctx.fillRect(gx, gy, 1.5, 1.5);
      }
    }
  }

  // Spotlight halo or subtle top glow (paid cards only)
  if (isPaid) {
    const glowRadius = activeStyle.design === 'spotlight' ? 860 : 620;
    const radial = ctx.createRadialGradient(220, 70, 20, 220, 70, glowRadius);
    radial.addColorStop(0, palette.glow);
    radial.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, width, height);

    if (activeStyle.design === 'spotlight') {
      const secondary = ctx.createRadialGradient(
        width - 120,
        height - 60,
        20,
        width - 120,
        height - 60,
        540
      );
      secondary.addColorStop(0, palette.glowSecondary);
      secondary.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = secondary;
      ctx.fillRect(0, 0, width, height);
    }
  }

  // Right-side 25% opacity website preview backdrop
  if (activeStyle.showPreview && assets.previewImage) {
    drawPreviewBackdrop(ctx, assets.previewImage, width, height);
  }

  // Top edge accent bar (paid cards only)
  if (isPaid) {
    ctx.fillStyle = palette.accent;
    ctx.fillRect(0, 0, width, 6);
  }

  const marginX = 64;

  // Header row: JUST SHIPPED — DEC 2026 SPRINT + Tier badge
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillStyle = palette.eyebrow;
  ctx.fillText('JUST SHIPPED — DEC 2026 SPRINT', marginX, 74);

  const isHero = launch.tier === 'hero';
  const isFeatured = launch.tier === 'featured';
  const tierText = isHero
    ? '⚡ HERO BOOSTER'
    : isFeatured
      ? '★ FEATURED SHIP'
      : 'SHIPPED';

  ctx.font = '700 18px "JetBrains Mono", monospace';
  const tierWidth = ctx.measureText(tierText).width;
  const badgeW = tierWidth + 32;
  const badgeX = width - marginX - badgeW;
  const badgeY = 44;

  drawRoundedRect(ctx, badgeX, badgeY, badgeW, 40, 6);
  ctx.fillStyle = palette.badgeBg;
  ctx.fill();
  if (isPaid && palette.badgeBorder !== 'transparent') {
    ctx.strokeStyle = palette.badgeBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  ctx.fillStyle = palette.badgeText;
  ctx.fillText(tierText, badgeX + 16, badgeY + 26);

  // Larger borderless website favicon (or monogram fallback)
  const iconX = marginX;
  const iconY = 132;
  const iconSize = 104;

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
    ctx.fillStyle = palette.badgeBg;
    ctx.fill();
    if (isPaid && palette.badgeBorder !== 'transparent') {
      ctx.strokeStyle = palette.badgeBorder;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    const initials = getInitials(launch.name);
    ctx.font = '800 34px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = palette.badgeText;
    const initW = ctx.measureText(initials).width;
    ctx.fillText(initials, iconX + (iconSize - initW) / 2, iconY + 64);
  }

  // App Name & Meta
  const textX = iconX + iconSize + 30;
  ctx.font = '800 48px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = palette.title;
  ctx.fillText(launch.name, textX, iconY + 48, width - textX - marginX);

  ctx.font = '500 21px "JetBrains Mono", monospace';
  ctx.fillStyle = palette.muted;
  const metaParts = [launch.category.toUpperCase()];
  if (launch.ship_type) metaParts.push(launch.ship_type.toUpperCase());
  metaParts.push(launch.maker_handle);
  ctx.fillText(metaParts.join('  //  '), textX, iconY + 88, width - textX - marginX);

  // Tagline
  ctx.font = '400 30px "DM Sans", system-ui, sans-serif';
  ctx.fillStyle = palette.body;
  const lines = wrapLines(ctx, launch.tagline, width - marginX * 2, 3);
  lines.forEach((line, idx) => {
    ctx.fillText(line, marginX, 314 + idx * 46);
  });

  // Footer divider
  const footerY = height - 104;
  ctx.beginPath();
  ctx.moveTo(marginX, footerY);
  ctx.lineTo(width - marginX, footerY);
  ctx.strokeStyle = palette.divider;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Brand + Domain URL
  const displayDomain = launch.url.replace(/^https?:\/\//, '').replace(/\/$/, '');
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillStyle = palette.muted;
  ctx.fillText(
    `SHIPRADAR.APP  ·  ${displayDomain}`,
    marginX,
    footerY + 56,
    width - marginX * 2 - 190
  );

  // Upvote stamp
  const voteLabel = `▲ ${launch.upvotes}`;
  ctx.font = '700 22px "JetBrains Mono", monospace';
  const voteW = ctx.measureText(voteLabel).width + 46;
  const voteX = width - marginX - voteW;
  const voteY = footerY + 26;

  drawRoundedRect(ctx, voteX, voteY, voteW, 46, 8);
  ctx.fillStyle = palette.badgeBg;
  ctx.fill();
  if (isPaid && palette.badgeBorder !== 'transparent') {
    ctx.strokeStyle = palette.badgeBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  ctx.fillStyle = palette.badgeText;
  ctx.fillText(voteLabel, voteX + 23, voteY + 31);
}

export function loadLaunchCardAssets(
  launch: ProductLaunch,
  onAssetReady: (assets: ShareCardAssets) => void
): () => void {
  let cancelled = false;
  const assets: ShareCardAssets = {};

  const safeUrl = getSafeExternalHref(launch.url);
  const domain = extractDomain(launch.url);

  if (safeUrl !== '#') {
    const previewSrc = `https://image.thum.io/get/width/900/crop/520/noanimate/${safeUrl}`;
    void loadCorsImage(previewSrc, true).then((img) => {
      if (cancelled || !img) return;
      assets.previewImage = img;
      onAssetReady({ ...assets });
    });
  }

  if (domain) {
    const proxySrc = `/api/favicon?domain=${encodeURIComponent(domain)}`;
    void loadCorsImage(proxySrc, false).then(async (img) => {
      if (cancelled) return;
      if (img) {
        assets.faviconImage = img;
        onAssetReady({ ...assets });
        return;
      }
      const fallbackSrc = `https://icon.horse/icon/${encodeURIComponent(domain)}`;
      const fallbackImg = await loadCorsImage(fallbackSrc, true);
      if (cancelled || !fallbackImg) return;
      assets.faviconImage = fallbackImg;
      onAssetReady({ ...assets });
    });
  }

  return () => {
    cancelled = true;
  };
}
