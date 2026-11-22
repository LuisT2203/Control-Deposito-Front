import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { apiUrl } from '../api-url';
import { Area } from '../model/area';
import { MensajeResponse } from '../model/mensaje-response';

@Injectable({
  providedIn: 'root'
})
export class AreaService {

  private baseURL = `${apiUrl()}/api/areas`;

  constructor(private http: HttpClient) { }

  listar(incluirInactivas = false): Observable<Area[]> {
    return this.http.get<MensajeResponse>(this.baseURL, { params: { incluirInactivas } }).pipe(
      map(resp => (resp.object as Area[]) ?? [])
    );
  }

  listarId(id: number): Observable<Area> {
    return this.http.get<MensajeResponse>(`${this.baseURL}/${id}`).pipe(
      map(resp => resp.object as Area)
    );
  }

  crear(area: Area): Observable<Area> {
    return this.http.post<MensajeResponse>(this.baseURL, area).pipe(
      map(resp => resp.object as Area)
    );
  }

  actualizar(area: Area): Observable<Area> {
    return this.http.put<MensajeResponse>(`${this.baseURL}/${area.idArea}`, area).pipe(
      map(resp => resp.object as Area)
    );
  }

  cambiarActivo(id: number, activo: boolean): Observable<Area> {
    return this.http.put<MensajeResponse>(`${this.baseURL}/${id}/activo`, null, { params: { activo } }).pipe(
      map(resp => resp.object as Area)
    );
  }
}
