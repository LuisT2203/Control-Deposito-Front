import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { apiUrl } from '../api-url';
import { MensajeResponse } from '../model/mensaje-response';
import { Movimiento } from '../model/movimiento';
import { Producto } from '../model/producto';
import { LoteDisponible } from '../model/entrega';
import { PrevisualizacionProductos, ResultadoImportacionProductos } from '../model/importacion-producto';

@Injectable({
  providedIn: 'root'
})
export class ProductoService {

  private baseURL = `${apiUrl()}/api/productos`;

  constructor(private http: HttpClient) { }

  listar(incluirInactivos = false): Observable<Producto[]> {
    return this.http.get<MensajeResponse>(this.baseURL, { params: { incluirInactivos } }).pipe(
      map(resp => (resp.object as Producto[]) ?? [])
    );
  }

  crear(producto: Producto): Observable<Producto> {
    return this.http.post<MensajeResponse>(this.baseURL, producto).pipe(
      map(resp => resp.object as Producto)
    );
  }

  actualizar(producto: Producto): Observable<Producto> {
    return this.http.put<MensajeResponse>(`${this.baseURL}/${producto.idProducto}`, producto).pipe(
      map(resp => resp.object as Producto)
    );
  }

  cambiarActivo(id: number, activo: boolean): Observable<Producto> {
    return this.http.put<MensajeResponse>(`${this.baseURL}/${id}/activo`, null, { params: { activo } }).pipe(
      map(resp => resp.object as Producto)
    );
  }

  kardex(id: number, desde?: string, hasta?: string): Observable<Movimiento[]> {
    const params: Record<string, string> = {};
    if (desde) {
      params['desde'] = desde;
    }
    if (hasta) {
      params['hasta'] = hasta;
    }
    return this.http.get<MensajeResponse>(`${this.baseURL}/${id}/kardex`, { params }).pipe(
      map(resp => (resp.object as Movimiento[]) ?? [])
    );
  }

  /** Lotes del producto, del que vence primero al último (RN23). */
  lotes(id: number, incluirSinSaldo = false): Observable<LoteDisponible[]> {
    return this.http.get<MensajeResponse>(`${this.baseURL}/${id}/lotes`, {
      params: { incluirSinSaldo }
    }).pipe(
      map(resp => (resp.object as LoteDisponible[]) ?? [])
    );
  }

  /** Plantilla de alta de productos (W2). */
  plantilla(): Observable<Blob> {
    return this.http.get(`${this.baseURL}/plantilla`, { responseType: 'blob' });
  }

  previsualizarImportacion(archivo: File): Observable<PrevisualizacionProductos> {
    const datos = new FormData();
    datos.append('archivo', archivo);
    return this.http.post<MensajeResponse>(`${this.baseURL}/previsualizar`, datos).pipe(
      map(resp => resp.object as PrevisualizacionProductos)
    );
  }

  confirmarImportacion(archivo: File): Observable<ResultadoImportacionProductos> {
    const datos = new FormData();
    datos.append('archivo', archivo);
    return this.http.post<MensajeResponse>(`${this.baseURL}/confirmar`, datos).pipe(
      map(resp => resp.object as ResultadoImportacionProductos)
    );
  }
}
