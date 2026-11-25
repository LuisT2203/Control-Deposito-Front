import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { apiUrl } from '../api-url';
import { Entrega, EntregaResumen, FiltroEntregas, TotalEntrega } from '../model/entrega';
import { MensajeResponse } from '../model/mensaje-response';

@Injectable({
  providedIn: 'root'
})
export class EntregaService {

  private baseURL = `${apiUrl()}/api/entregas`;

  constructor(private http: HttpClient) { }

  registrar(entrega: Entrega): Observable<Entrega> {
    return this.http.post<MensajeResponse>(this.baseURL, entrega).pipe(
      map(resp => resp.object as Entrega)
    );
  }

  /**
   * Historial de entregas. Sin fechas el servidor toma el mes en curso, que es
   * el uso real: «qué se le entregó a Consuelo este mes».
   */
  listar(filtro: FiltroEntregas = {}): Observable<EntregaResumen[]> {
    return this.http.get<MensajeResponse>(this.baseURL, { params: this.parametros(filtro) }).pipe(
      map(resp => (resp.object as EntregaResumen[]) ?? [])
    );
  }

  /** Totales por producto con el mismo filtro del historial. */
  totales(filtro: FiltroEntregas = {}): Observable<TotalEntrega[]> {
    return this.http.get<MensajeResponse>(`${this.baseURL}/totales`, { params: this.parametros(filtro) }).pipe(
      map(resp => (resp.object as TotalEntrega[]) ?? [])
    );
  }

  detalle(id: number): Observable<Entrega> {
    return this.http.get<MensajeResponse>(`${this.baseURL}/${id}`).pipe(
      map(resp => resp.object as Entrega)
    );
  }

  /** Cuándo se entregó por última vez ese producto a esa área (ISO) o null. */
  ultima(idArea: number, idProducto: number): Observable<string | null> {
    return this.http.get<MensajeResponse>(`${this.baseURL}/ultima`, { params: { idArea, idProducto } }).pipe(
      map(resp => (resp.object as string | null) ?? null)
    );
  }

  private parametros(filtro: FiltroEntregas): Record<string, string> {
    const params: Record<string, string> = {};
    if (filtro.tipo) {
      params['tipo'] = filtro.tipo;
    }
    if (filtro.desde) {
      params['desde'] = filtro.desde;
    }
    if (filtro.hasta) {
      params['hasta'] = filtro.hasta;
    }
    if (filtro.idPersona) {
      params['idPersona'] = String(filtro.idPersona);
    }
    if (filtro.idArea) {
      params['idArea'] = String(filtro.idArea);
    }
    if (filtro.idProducto) {
      params['idProducto'] = String(filtro.idProducto);
    }
    return params;
  }
}
