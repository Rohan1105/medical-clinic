import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root'
})
export class BookingService {

    private API_BASE =
        'https://duhpltbk52.execute-api.ap-south-1.amazonaws.com';

    constructor(private http: HttpClient) { }

    createBooking(payload: any): Observable<any> {
        return this.http.post(`${this.API_BASE}/booking`, payload);
    }

    getBookingStatus(requestId: string): Observable<any> {
        return this.http.get(`${this.API_BASE}/booking/${requestId}`);
    }
}
