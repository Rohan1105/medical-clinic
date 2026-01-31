import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BookingService } from '../services/booking.service';

@Component({
  selector: 'app-booking',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './booking.component.html',
  styleUrl: './booking.component.scss'
})
export class BookingComponent {

  bookingPayload = {
    name: '',
    gender: '',
    dob: '',
    services: [] as string[]
  };

  requestId: string | null = null;
  status: any = null;
  logs: string[] = [];
  pollingInterval: any = null;

  constructor(private bookingService: BookingService) {}

  toggleService(service: string) {
    const idx = this.bookingPayload.services.indexOf(service);
    if (idx > -1) {
      this.bookingPayload.services.splice(idx, 1);
    } else {
      this.bookingPayload.services.push(service);
    }
  }

  submitBooking() {
    this.logs = [];
    this.status = null;
    this.requestId = null;

    this.bookingService.createBooking(this.bookingPayload)
      .subscribe((res) => {
        this.requestId = res.requestId;
        this.logs.push(`Booking submitted. RequestId=${this.requestId}`);
        this.startPolling();
      });
  }

  startPolling() {
    this.pollingInterval = setInterval(() => {
      this.fetchStatus();
    }, 2000);
  }

  fetchStatus() {
  if (!this.requestId) return;

  this.bookingService.getBookingStatus(this.requestId)
    .subscribe((res) => {
      this.status = res;

      this.logs.push(
        `Status: ${res.status}, Steps: ${res.stepsCompleted?.join(', ') || '—'}`
      );

      // Failure case
      if (res.status === 'FAILED') {
        this.logs.push(`Failed: ${res.errorReason}`);
        clearInterval(this.pollingInterval);
        return;
      }

      // Workflow completed
      if (res.stepsCompleted?.includes('HOLIDAY_CHECK_DONE')) {
        this.logs.push(`Booking processing completed`);
        this.logs.push(`Initial price: ${res.basePrice}`);
        this.logs.push(`Final price: ${res.finalPrice}`);
        clearInterval(this.pollingInterval);
        return;
      }
    });
}

}