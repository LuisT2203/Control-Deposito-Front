import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { apiUrl } from '../api-url';
import { Entrega } from '../model/entrega';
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
}
