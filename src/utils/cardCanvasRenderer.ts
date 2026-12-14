import { BRAND_DOMAIN, BRAND_NAME, CARD_STYLES } from '../constants/sanctuaryData';
import type { CardStyleId } from '../types/sanctuary';

export interface RenderCardOptions {
  styleId: CardStyleId;
  message: string;
  recipientName?: string;
  senderName?: string;
  categoryLabel?: string;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

/**
 * Renders a crisp 1080x1350 (4:5 portrait) PNG affection card using Canvas 2D
 * with the selected visual style artwork, subtle sanctuary arch geometry, and serif typography.
 */
export async function renderAffectionCardBlob(options: RenderCardOptions): Promise<Blob> {
  const style = CARD_STYLES.find((s) => s.id === options.styleId) ?? CARD_STYLES[0];
  const width = 1080;
  const height = 1350;

  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed gracefully with system serif fallback if font loading fails
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Não foi possível inicializar o renderizador do cartão.');
  }

  // 1. Base fallback gradient
  const grad = ctx.createLinearGradient(0, 0, width, height);
  if (style.isDark) {
    grad.addColorStop(0, '#16233E');
    grad.addColorStop(0.55, '#223557');
    grad.addColorStop(1, '#142038');
  } else if (style.id === 'papel-flores') {
    grad.addColorStop(0, '#F7F5EE');
    grad.addColorStop(0.5, '#F2EFE6');
    grad.addColorStop(1, '#EFEAE2');
  } else {
    grad.addColorStop(0, '#FBF6EB');
    grad.addColorStop(0.5, '#F5ECDE');
    grad.addColorStop(1, '#EFE5D6');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // 2. Background fine-art image (cover-cropped slightly zoomed to keep edges clean)
  try {
    const img = await loadImage(style.imageUrl);
    const zoom = style.id === 'luz-amanhecer' ? 1.08 : 1.18;
    const scale = Math.max(width / img.width, height / img.height) * zoom;
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    const dx = (width - drawW) / 2;
    const dy = (height - drawH) / 2;
    ctx.drawImage(img, dx, dy, drawW, drawH);
  } catch {
    // Graceful fallback gradient already rendered
  }

  // 3. Soft reading veil / scrim for guaranteed AA+ text legibility
  const veil = ctx.createRadialGradient(
    width / 2,
    height * 0.48,
    80,
    width / 2,
    height * 0.48,
    height * 0.56,
  );
  if (style.isDark) {
    veil.addColorStop(0, 'rgba(17, 27, 48, 0.72)');
    veil.addColorStop(1, 'rgba(17, 27, 48, 0.50)');
  } else if (style.id === 'papel-flores') {
    veil.addColorStop(0, 'rgba(252, 250, 245, 0.88)');
    veil.addColorStop(0.65, 'rgba(252, 250, 245, 0.68)');
    veil.addColorStop(1, 'rgba(252, 250, 245, 0.20)');
  } else {
    veil.addColorStop(0, 'rgba(252, 249, 243, 0.68)');
    veil.addColorStop(1, 'rgba(252, 249, 243, 0.25)');
  }
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, width, height);

  // 4. Delicate architectural sanctuary arch hairline frame
  ctx.save();
  ctx.strokeStyle = style.isDark ? 'rgba(223, 193, 138, 0.45)' : 'rgba(166, 127, 63, 0.36)';
  ctx.lineWidth = 2;
  const padX = 86;
  const padTop = 94;
  const padBottom = 94;
  const archRadius = (width - padX * 2) / 2;

  ctx.beginPath();
  ctx.moveTo(padX, height - padBottom);
  ctx.lineTo(padX, padTop + archRadius * 0.52);
  ctx.quadraticCurveTo(padX, padTop, width / 2, padTop);
  ctx.quadraticCurveTo(width - padX, padTop, width - padX, padTop + archRadius * 0.52);
  ctx.lineTo(width - padX, height - padBottom);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  // 5. Category kicker at upper arch
  ctx.textAlign = 'center';
  if (options.categoryLabel) {
    ctx.fillStyle = style.accentColor;
    ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(options.categoryLabel, width / 2, 255);
  }

  // Small refined gold line divider
  ctx.strokeStyle = style.accentColor;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 42, 286);
  ctx.lineTo(width / 2 + 42, 286);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // 6. Optional recipient salutation
  let contentStartY = 390;
  if (options.recipientName?.trim()) {
    ctx.fillStyle = style.mutedColor;
    ctx.font = 'italic 400 38px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(`Para ${options.recipientName.trim()},`, width / 2, 370);
    contentStartY = 445;
  }

  // 7. Main message in Cormorant Garamond
  const cleanMessage = options.message.trim();
  const fontSize = cleanMessage.length > 260 ? 40 : cleanMessage.length > 150 ? 46 : 54;
  const lineHeight = Math.round(fontSize * 1.42);
  ctx.font = `500 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
  ctx.fillStyle = style.textColor;

  const lines = wrapTextLines(ctx, cleanMessage, width - 250);
  const totalTextHeight = lines.length * lineHeight;
  const availableCenterY = options.recipientName?.trim() ? 670 : 645;
  let y = Math.max(contentStartY, availableCenterY - totalTextHeight / 2 + fontSize * 0.4);

  for (const line of lines) {
    ctx.fillText(line, width / 2, y);
    y += lineHeight;
  }

  // 8. Optional signature
  if (options.senderName?.trim()) {
    const sigY = Math.min(height - 230, Math.max(y + 52, 950));
    ctx.fillStyle = style.accentColor;
    ctx.font = 'italic 500 38px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(`— ${options.senderName.trim()}`, width / 2, sigY);
  }

  // 9. Quiet brand colophon
  ctx.fillStyle = style.mutedColor;
  ctx.globalAlpha = 0.78;
  ctx.font = '500 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`${BRAND_NAME}  ·  ${BRAND_DOMAIN}`, width / 2, height - 134);
  ctx.globalAlpha = 1;

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Falha ao exportar a imagem do cartão.'));
          return;
        }
        resolve(blob);
      },
      'image/png',
      0.96,
    );
  });
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
