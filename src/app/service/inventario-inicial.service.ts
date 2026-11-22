import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { apiUrl } from '../api-url';
import { Ingreso } from '../model/ingreso';
import { PrevisualizacionInventario } from '../model/inventario-inicial';
import { MensajeResponse } from '../model/mensaje-response';

@Injectable({
  providedIn: 'root'
})
export class InventarioInicialService {

  private baseURL = `${apiUrl()}/api/inventario-inicial`;

  constructor(private http: HttpClient) { }

  plantilla(): Observable<Blob> {
    return this.http.get(`${this.baseURL}/plantilla`, { responseType: 'blob' });
  }

  previsualizar(archivo: File): Observable<PrevisualizacionInventario> {
    const datos = new FormData();
    datos.append('archivo', archivo);
    return this.http.post<MensajeResponse>(`${this.baseURL}/previsualizar`, datos).pipe(
      map(resp => resp.object as PrevisualizacionInventario)
    );
  }

  confirmar(archivo: File, fecha: string): Observable<Ingreso> {
    const datos = new FormData();
    datos.append('archivo', archivo);
    datos.append('fecha', fecha);
    return this.http.post<MensajeResponse>(`${this.baseURL}/confirmar`, datos).pipe(
      map(resp => resp.object as Ingreso)
    );
  }
}
