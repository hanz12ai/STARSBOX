import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent, IonList, IonItem, IonAvatar, IonLabel, IonButton, IonIcon, IonProgressBar, IonToast } from '@ionic/angular/standalone';
import { Router } from '@angular/router';

interface OrderItem {
  name: string;
  quantity: number;
  price?: number;
  image?: string;
  details?: string;
}

@Component({
  selector: 'app-order-summary',
  standalone: true,
  imports: [CommonModule, IonContent, IonList, IonItem, IonAvatar, IonLabel, IonButton, IonIcon, IonProgressBar, IonToast],
  templateUrl: './order-summary.page.html',
  styleUrls: ['./order-summary.page.scss']
})
export class OrderSummaryPage implements OnInit {
  items: OrderItem[] = [];
  total = 0;
  currency = '$';
  delivered = false;
  deliveredToast = false;
  secondsLeft = 0;
  totalSeconds = 0;
  private interval: any;

  constructor(private router: Router) {}

  ngOnInit() {
    const raw = localStorage.getItem('last_order_items');
    this.items = raw ? JSON.parse(raw) : [];
    const t = localStorage.getItem('last_order_total');
    this.total = t ? Number(t) : this.items.reduce((s, it) => s + (it.price || 0) * (it.quantity || 1), 0);

    // initialize countdown from ETA
    const startRaw = localStorage.getItem('delivery_start');
    const etaRaw = localStorage.getItem('delivery_eta');
    if (startRaw && etaRaw) {
      const start = Number(startRaw);
      const eta = Number(etaRaw);
      const now = Date.now();
      const totalMs = Math.max(eta - start, 0);
      const leftMs = Math.max(eta - now, 0);
      this.totalSeconds = Math.max(Math.ceil(totalMs / 1000), 1);
      this.secondsLeft = Math.ceil(leftMs / 1000);
      if (this.secondsLeft <= 0) {
        this.delivered = true;
      } else {
        this.startCountdown();
      }
    } else {
      // fallback 25–45 min
      const mins = Math.floor(Math.random() * (45 - 25 + 1)) + 25;
      this.totalSeconds = mins * 60;
      this.secondsLeft = this.totalSeconds;
      this.startCountdown();
    }
  }

  get estimatedWindow(): string {
    const etaRaw = localStorage.getItem('delivery_eta');
    if (!etaRaw) return '25–45 min';
    const eta = Number(etaRaw);
    if (!eta) return '25–45 min';
    const start = new Date(eta - 10 * 60 * 1000);
    const end = new Date(eta + 5 * 60 * 1000);
    return `${this.formatTime(start)}–${this.formatTime(end)}`;
  }

  private formatTime(d: Date): string {
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  get minutesLeft() { return Math.floor(this.secondsLeft / 60); }
  get progressValue() {
    if (this.totalSeconds === 0) return 0;
    return 1 - this.secondsLeft / this.totalSeconds;
  }

  private startCountdown() {
    clearInterval(this.interval);
    this.interval = setInterval(() => {
      if (this.secondsLeft > 0) {
        this.secondsLeft--;
      } else {
        clearInterval(this.interval);
        this.delivered = true;
      }
    }, 1000);
  }

  markReceived() {
    // Stop countdown and mark as delivered
    clearInterval(this.interval);
    this.delivered = true;
    // Clear persisted ETA and last order data
    localStorage.removeItem('delivery_start');
    localStorage.removeItem('delivery_eta');
    localStorage.removeItem('last_order_items');
    localStorage.removeItem('last_order_total');
    localStorage.removeItem('lastOrder');
    // Show success toast
    this.deliveredToast = true;
  }

  goOrders() {
    this.router.navigate(['/cart']);
  }

  onDeliveredToastDismiss() {
    this.deliveredToast = false;
    this.router.navigate(['/cart']);
  }
}
