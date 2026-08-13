'use client';

import { useRef, useState } from 'react';
import { IconDownload } from '@/components/Icon';

export interface DonorCardData {
  name: string;
  bloodType: string;
  region?: string;
  id: string;
  status: 'ELIGIBLE' | 'RESTING' | 'UNAVAILABLE';
  memberSince?: string;
}

const STATUS_TEXT: Record<DonorCardData['status'], string> = {
  ELIGIBLE: 'Eligible to donate',
  RESTING: 'Resting period',
  UNAVAILABLE: 'Currently unavailable',
};

/** Short, human-readable reference derived from the Mongo id. */
function shortId(id: string) {
  return `LL-${id.slice(-8).toUpperCase()}`;
}

/* ------------------------------------------------------------------ *
 * Canvas renderer — redraws the same design at 2x for a crisp PNG.
 * Uses the web fonts already loaded by the page, so the download
 * matches what is on screen. No third-party libraries involved.
 * ------------------------------------------------------------------ */
const W = 520;
const H = 320;
const PAD = 28;

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number, r: number,
) {
  if (typeof (ctx as any).roundRect === 'function') {
    ctx.beginPath();
    (ctx as any).roundRect(x, y, w, h, r);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxWidth) t = t.slice(0, -1);
  return `${t}…`;
}

async function drawCard(canvas: HTMLCanvasElement, d: DonorCardData) {
  const scale = 2;
  canvas.width = W * scale;
  canvas.height = H * scale;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);

  // Card background
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#c41e2f');
  grad.addColorStop(0.62, '#8e1414');
  grad.addColorStop(1, '#6d0f0f');
  roundRect(ctx, 0, 0, W, H, 26);
  ctx.fillStyle = grad;
  ctx.fill();

  // Decorative circle (clipped to the card)
  ctx.save();
  roundRect(ctx, 0, 0, W, H, 26);
  ctx.clip();
  ctx.beginPath();
  ctx.arc(W - 40, H + 10, 120, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.fill();
  ctx.restore();

  // Wordmark
  ctx.textBaseline = 'alphabetic';
  ctx.font = "800 23px 'Baloo 2', ui-rounded, system-ui, sans-serif";
  ctx.fillStyle = '#ffffff';
  ctx.fillText('life', PAD, PAD + 20);
  const lifeW = ctx.measureText('life').width;
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.fillText('link', PAD + lifeW, PAD + 20);

  // "DONOR CARD" chip
  ctx.font = "800 10px 'Nunito Sans', system-ui, sans-serif";
  const chipLabel = 'DONOR CARD';
  const chipTextW = ctx.measureText(chipLabel).width + 3 * chipLabel.length * 0.08;
  const chipW = chipTextW + 24;
  const chipH = 24;
  roundRect(ctx, W - PAD - chipW, PAD + 2, chipW, chipH, 12);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(chipLabel, W - PAD - chipW / 2, PAD + 18);
  ctx.textAlign = 'left';

  // Blood-type tile
  const tile = 96;
  const tileY = 104;
  roundRect(ctx, PAD, tileY, tile, tile, 22);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.font = "800 34px 'Baloo 2', ui-rounded, system-ui, sans-serif";
  ctx.fillStyle = '#8e1414';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(d.bloodType, PAD + tile / 2, tileY + tile / 2 + 2);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Name + meta
  const textX = PAD + tile + 20;
  const textMax = W - textX - PAD;
  ctx.font = "800 26px 'Baloo 2', ui-rounded, system-ui, sans-serif";
  ctx.fillStyle = '#ffffff';
  ctx.fillText(fitText(ctx, d.name, textMax), textX, tileY + 40);

  ctx.font = "700 13px 'Nunito Sans', system-ui, sans-serif";
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  const meta = [d.region, d.memberSince ? `Donor since ${d.memberSince}` : null]
    .filter(Boolean)
    .join('  ·  ');
  if (meta) ctx.fillText(fitText(ctx, meta, textMax), textX, tileY + 64);

  ctx.font = "700 12px 'Nunito Sans', system-ui, sans-serif";
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText(fitText(ctx, 'Registered blood donor', textMax), textX, tileY + 86);

  // Divider
  const footY = H - PAD - 34;
  ctx.beginPath();
  ctx.moveTo(PAD, footY);
  ctx.lineTo(W - PAD, footY);
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Reference id
  ctx.font = "600 11.5px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText(shortId(d.id), PAD, footY + 24);

  // Status chip
  const statusLabel = STATUS_TEXT[d.status].toUpperCase();
  ctx.font = "800 10.5px 'Nunito Sans', system-ui, sans-serif";
  const sW = ctx.measureText(statusLabel).width + 24;
  roundRect(ctx, W - PAD - sW, footY + 8, sW, 22, 11);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(statusLabel, W - PAD - sW / 2, footY + 23);
  ctx.textAlign = 'left';
}

export default function DonorCard({ data }: { data: DonorCardData }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [busy, setBusy] = useState(false);

  const download = async () => {
    setBusy(true);
    try {
      // Make sure the display fonts are ready, otherwise canvas silently
      // falls back to a system font and the PNG looks nothing like the page.
      if (document.fonts) {
        await Promise.all([
          document.fonts.load("800 34px 'Baloo 2'"),
          document.fonts.load("800 26px 'Baloo 2'"),
          document.fonts.load("700 13px 'Nunito Sans'"),
        ]).catch(() => undefined);
        await document.fonts.ready;
      }

      const canvas = canvasRef.current!;
      await drawCard(canvas, data);

      const blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) return;

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lifelink-donor-card-${data.bloodType.replace('+', 'pos').replace('-', 'neg')}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="donor-card">
        <div className="dc-top">
          <span className="dc-brand">
            life<em>link</em>
          </span>
          <span className="dc-kind">Donor card</span>
        </div>

        <div className="dc-body">
          <div className="dc-type">{data.bloodType}</div>
          <div style={{ minWidth: 0 }}>
            <div className="dc-name">{data.name}</div>
            <div className="dc-meta">
              {[data.region, data.memberSince ? `Donor since ${data.memberSince}` : null]
                .filter(Boolean)
                .join('  ·  ')}
            </div>
            <div className="dc-meta" style={{ opacity: 0.7 }}>Registered blood donor</div>
          </div>
        </div>

        <div className="dc-foot">
          <span className="dc-id">{shortId(data.id)}</span>
          <span className="dc-status">{STATUS_TEXT[data.status]}</span>
        </div>
      </div>

      <div className="row mt-2" style={{ flexWrap: 'wrap' }}>
        <button className="btn btn-primary btn-sm" onClick={download} disabled={busy}>
          {busy ? 'Preparing…' : <><IconDownload size={16} />Download card (PNG)</>}
        </button>
        <span className="muted" style={{ fontSize: 13 }}>
          Carry it on your phone. Blood type is confirmed by the hospital laboratory before donation.
        </span>
      </div>

      <canvas ref={canvasRef} style={{ display: 'none' }} aria-hidden />
    </div>
  );
}
