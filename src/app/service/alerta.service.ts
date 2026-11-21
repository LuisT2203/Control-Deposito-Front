import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { apiUrl } from '../api-url';
import { Alertas } from '../model/alerta';
import { MensajeResponse } from '../model/mensaje-response';

@Injectable({
  providedIn: 'root'
})
export class AlertaService {

  private baseURL = `${apiUrl()}/api/alertas`;

  constructor(private http: HttpClient) { }

  listar(): Observable<Alertas> {
    return this.http.get<MensajeResponse>(this.baseURL).pipe(
      map(resp => {
        const alertas = resp.object as Alertas;
        return {
          stockBajo: alertas?.stockBajo ?? [],
          porVencer: alertas?.porVencer ?? [],
          vencidos: alertas?.vencidos ?? []
        };
      })
    );
  }
}
