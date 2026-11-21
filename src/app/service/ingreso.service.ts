import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { apiUrl } from '../api-url';
import { Ingreso } from '../model/ingreso';
import { MensajeResponse } from '../model/mensaje-response';

@Injectable({
  providedIn: 'root'
})
export class IngresoService {

  private baseURL = `${apiUrl()}/api/ingresos`;

  constructor(private http: HttpClient) { }

  registrar(ingreso: Ingreso): Observable<Ingreso> {
    return this.http.post<MensajeResponse>(this.baseURL, ingreso).pipe(
      map(resp => resp.object as Ingreso)
    );
  }

  detalle(id: number): Observable<Ingreso> {
    return this.http.get<MensajeResponse>(`${this.baseURL}/${id}`).pipe(
      map(resp => resp.object as Ingreso)
    );
  }
}
