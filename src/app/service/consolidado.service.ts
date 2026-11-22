import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { apiUrl } from '../api-url';
import { Consolidado } from '../model/consolidado';
import { MensajeResponse } from '../model/mensaje-response';

@Injectable({
  providedIn: 'root'
})
export class ConsolidadoService {

  private baseURL = `${apiUrl()}/api/consolidado`;

  constructor(private http: HttpClient) { }

  listar(mes: string): Observable<Consolidado> {
    return this.http.get<MensajeResponse>(this.baseURL, { params: { mes } }).pipe(
      map(resp => resp.object as Consolidado)
    );
  }

  /** El mismo consolidado en Excel (RF19). */
  exportar(mes: string): Observable<Blob> {
    return this.http.get(`${this.baseURL}/exportar`, {
      params: { mes },
      responseType: 'blob'
    });
  }
}
