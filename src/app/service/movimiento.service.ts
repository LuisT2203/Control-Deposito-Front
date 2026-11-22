import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { apiUrl } from '../api-url';
import { MensajeResponse } from '../model/mensaje-response';
import { Movimiento } from '../model/movimiento';

@Injectable({
  providedIn: 'root'
})
export class MovimientoService {

  private baseURL = `${apiUrl()}/api/movimientos`;

  constructor(private http: HttpClient) { }

  ultimos(limite = 5): Observable<Movimiento[]> {
    return this.http.get<MensajeResponse>(this.baseURL, { params: { limite } }).pipe(
      map(resp => (resp.object as Movimiento[]) ?? [])
    );
  }
}
