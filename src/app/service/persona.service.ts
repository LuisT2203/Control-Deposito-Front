import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { apiUrl } from '../api-url';
import { MensajeResponse } from '../model/mensaje-response';
import { Persona } from '../model/persona';

/** Personal del colegio: integrantes con o sin área a cargo (D44). */
@Injectable({
  providedIn: 'root'
})
export class PersonaService {

  private baseURL = `${apiUrl()}/api/personas`;

  constructor(private http: HttpClient) { }

  listar(incluirInactivos = false): Observable<Persona[]> {
    return this.http.get<MensajeResponse>(this.baseURL, { params: { incluirInactivos } }).pipe(
      map(resp => (resp.object as Persona[]) ?? [])
    );
  }

  crear(nombre: string): Observable<Persona> {
    return this.http.post<MensajeResponse>(this.baseURL, { nombre }).pipe(
      map(resp => resp.object as Persona)
    );
  }

  actualizar(persona: Persona): Observable<Persona> {
    return this.http.put<MensajeResponse>(`${this.baseURL}/${persona.idPersona}`, persona).pipe(
      map(resp => resp.object as Persona)
    );
  }

  cambiarActivo(id: number, activo: boolean): Observable<Persona> {
    return this.http.put<MensajeResponse>(`${this.baseURL}/${id}/activo`, null, { params: { activo } }).pipe(
      map(resp => resp.object as Persona)
    );
  }
}
