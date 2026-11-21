import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { apiUrl } from '../api-url';
import { MensajeResponse } from '../model/mensaje-response';
import { Periodo } from '../model/periodo';

@Injectable({
  providedIn: 'root'
})
export class PeriodoService {

  private baseURL = `${apiUrl()}/api/periodos`;

  constructor(private http: HttpClient) { }

  listar(idArea: number, idProducto?: number | null): Observable<Periodo[]> {
    const params: Record<string, string | number> = { idArea };
    if (idProducto) {
      params['idProducto'] = idProducto;
    }
    return this.http.get<MensajeResponse>(this.baseURL, { params }).pipe(
      map(resp => (resp.object as Periodo[]) ?? [])
    );
  }

  /** Cierre administrativo: solo ADMIN y con motivo (RN34). */
  cerrar(id: number, motivo: string): Observable<Periodo> {
    return this.http.post<MensajeResponse>(`${this.baseURL}/${id}/cierre`, { motivo }).pipe(
      map(resp => resp.object as Periodo)
    );
  }
}
