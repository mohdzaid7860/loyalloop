import { Injectable } from '@angular/core';
import * as QRCode from 'qrcode';

export interface QrRenderOptions {
  size?: number;
  foregroundColor?: string;
  backgroundColor?: string;
  logoUrl?: string | null;
  quietZoneModules?: number;
  label?: string;
}

@Injectable({ providedIn: 'root' })
export class QrService {
  /**
   * Renders a high-contrast, scannable QR code onto a canvas with
   * Error Correction Level H (30% recovery) and proper quiet zone.
   * Safely composites an optional center logo at <= 20% of QR width.
   */
  async renderToCanvas(
    canvas: HTMLCanvasElement,
    data: string,
    options: QrRenderOptions = {}
  ): Promise<void> {
    const size = options.size ?? 320;
    const fg = options.foregroundColor ?? '#172033';
    const bg = options.backgroundColor ?? '#FFFFFF';
    const margin = options.quietZoneModules ?? 4;

    canvas.width = size;
    canvas.height = size;

    await QRCode.toCanvas(canvas, data, {
      width: size,
      margin,
      errorCorrectionLevel: 'H',
      color: {
        dark: fg,
        light: bg
      }
    });

    if (options.logoUrl) {
      await this.drawCenterLogo(canvas, options.logoUrl, size, bg);
    }
  }

  async generateDataUrl(data: string, options: QrRenderOptions = {}): Promise<string> {
    const canvas = document.createElement('canvas');
    await this.renderToCanvas(canvas, data, options);
    return canvas.toDataURL('image/png');
  }

  async generateSvgString(data: string, options: QrRenderOptions = {}): Promise<string> {
    const fg = options.foregroundColor ?? '#172033';
    const bg = options.backgroundColor ?? '#FFFFFF';
    const margin = options.quietZoneModules ?? 4;

    return QRCode.toString(data, {
      type: 'svg',
      margin,
      errorCorrectionLevel: 'H',
      width: options.size ?? 360,
      color: {
        dark: fg,
        light: bg
      }
    });
  }

  async downloadPng(data: string, filename: string, options: QrRenderOptions = {}): Promise<void> {
    const dataUrl = await this.generateDataUrl(data, { ...options, size: options.size ?? 1024 });
    this.triggerDownload(dataUrl, filename.endsWith('.png') ? filename : `${filename}.png`);
  }

  async downloadSvg(data: string, filename: string, options: QrRenderOptions = {}): Promise<void> {
    const svg = await this.generateSvgString(data, { ...options, size: options.size ?? 512 });
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    this.triggerDownload(url, filename.endsWith('.svg') ? filename : `${filename}.svg`);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  private drawCenterLogo(
    canvas: HTMLCanvasElement,
    logoUrl: string,
    size: number,
    bgColor: string
  ): Promise<void> {
    return new Promise(resolve => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve();
          return;
        }
        // Keep logo <= 20% of QR dimension to preserve error correction H scannability
        const boxSize = Math.round(size * 0.2);
        const pad = Math.round(boxSize * 0.16);
        const x = Math.round((size - boxSize) / 2);
        const y = Math.round((size - boxSize) / 2);
        const radius = Math.round(boxSize * 0.22);

        // Draw rounded white badge behind logo
        ctx.save();
        ctx.fillStyle = bgColor;
        this.roundRect(ctx, x - pad, y - pad, boxSize + pad * 2, boxSize + pad * 2, radius);
        ctx.fill();
        ctx.strokeStyle = 'rgba(23, 32, 51, 0.08)';
        ctx.lineWidth = Math.max(1, size * 0.004);
        ctx.stroke();

        // Clip and draw logo
        this.roundRect(ctx, x, y, boxSize, boxSize, Math.round(radius * 0.75));
        ctx.clip();
        ctx.drawImage(img, x, y, boxSize, boxSize);
        ctx.restore();
        resolve();
      };
      img.onerror = () => resolve(); // Fail gracefully without breaking QR scannability
      img.src = logoUrl;
    });
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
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

  private triggerDownload(href: string, filename: string): void {
    const link = document.createElement('a');
    link.href = href;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
