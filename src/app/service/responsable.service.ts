import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { apiUrl } from '../api-url';
import { MensajeResponse } from '../model/mensaje-response';
import { Responsable } from '../model/responsable';

@Injectable({
  providedIn: 'root'
})
export class ResponsableService {

  private baseURL = `${apiUrl()}/api/responsables`;

  constructor(private http: HttpClient) { }

  listar(incluirInactivos = false): Observable<Responsable[]> {
    return this.http.get<MensajeResponse>(this.baseURL, { params: { incluirInactivos } }).pipe(
      map(resp => (resp.object as Responsable[]) ?? [])
    );
  }

  crear(nombre: string): Observable<Responsable> {
    return this.http.post<MensajeResponse>(this.baseURL, { nombre }).pipe(
      map(resp => resp.object as Responsable)
    );
  }

  actualizar(responsable: Responsable): Observable<Responsable> {
    return this.http.put<MensajeResponse>(`${this.baseURL}/${responsable.idResponsable}`, responsable).pipe(
      map(resp => resp.object as Responsable)
    );
  }

  cambiarActivo(id: number, activo: boolean): Observable<Responsable> {
    return this.http.put<MensajeResponse>(`${this.baseURL}/${id}/activo`, null, { params: { activo } }).pipe(
      map(resp => resp.object as Responsable)
    );
  }
}
