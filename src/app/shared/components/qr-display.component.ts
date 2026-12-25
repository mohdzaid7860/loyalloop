import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  Input,
  OnChanges,
  SimpleChanges,
  ViewChild
} from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { QrService } from '../../core/services/qr.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-qr-display',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  styles: [':host { display: block; }'],
  template: `
    <div class="flex flex-col items-center justify-center w-full">
      <div
        class="relative flex items-center justify-center bg-white"
        [ngClass]="framed ? 'rounded-2xl p-3 border border-slate-100 shadow-sm' : 'rounded-xl p-0'"
      >
        <canvas #qrCanvas class="block mx-auto rounded-lg" [style.width.px]="size" [style.height.px]="size"></canvas>
      </div>

      <div *ngIf="showActions" class="mt-4 flex flex-wrap items-center justify-center gap-2">
        <button type="button" (click)="downloadPng()" class="ll-btn-primary text-xs px-3.5 py-2">
          <lucide-icon name="download" class="h-3.5 w-3.5"></lucide-icon>
          <span>Download PNG</span>
        </button>
        <button type="button" (click)="downloadSvg()" class="ll-btn-secondary text-xs px-3.5 py-2">
          <lucide-icon name="download" class="h-3.5 w-3.5"></lucide-icon>
          <span>Download SVG</span>
        </button>
      </div>
    </div>
  `
})
export class QrDisplayComponent implements AfterViewInit, OnChanges {
  @Input() value = '';
  @Input() size = 220;
  @Input() foregroundColor = '#172033';
  @Input() backgroundColor = '#FFFFFF';
  @Input() logoUrl: string | null = null;
  @Input() filename = 'loyalloop-qr';
  @Input() showActions = true;
  @Input() framed = true;

  @ViewChild('qrCanvas') canvasRef?: ElementRef<HTMLCanvasElement>;

  private viewReady = false;

  constructor(
    private readonly qr: QrService,
    private readonly toast: ToastService
  ) {}

  ngAfterViewInit(): void {
    this.viewReady = true;
    this.render();
  }

  ngOnChanges(_changes: SimpleChanges): void {
    if (this.viewReady) {
      this.render();
    }
  }

  private async render(): Promise<void> {
    if (!this.canvasRef?.nativeElement || !this.value) {
      return;
    }
    try {
      await this.qr.renderToCanvas(this.canvasRef.nativeElement, this.value, {
        size: this.size,
        foregroundColor: this.foregroundColor,
        backgroundColor: this.backgroundColor,
        logoUrl: this.logoUrl,
        quietZoneModules: 3
      });
    } catch {
      this.toast.error('QR generation failed', 'Could not render QR code for the provided link.');
    }
  }

  async downloadPng(): Promise<void> {
    if (!this.value) return;
    await this.qr.downloadPng(this.value, this.filename, {
      foregroundColor: this.foregroundColor,
      backgroundColor: this.backgroundColor,
      logoUrl: this.logoUrl,
      quietZoneModules: 4
    });
    this.toast.success('PNG downloaded', `${this.filename}.png is ready to print or share.`);
  }

  async downloadSvg(): Promise<void> {
    if (!this.value) return;
    await this.qr.downloadSvg(this.value, this.filename, {
      foregroundColor: this.foregroundColor,
      backgroundColor: this.backgroundColor,
      quietZoneModules: 4
    });
    this.toast.success('SVG downloaded', `${this.filename}.svg saved for high-res printing.`);
  }
}
