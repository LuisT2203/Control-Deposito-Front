import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { apiUrl } from '../api-url';
import { MensajeResponse } from '../model/mensaje-response';
import { Baja, BajaResultado, Devolucion, DevolucionResultado, Ajuste, AjusteResultado } from '../model/movimiento-especial';

/** Salidas que corrigen: devolución al lote de origen y baja con motivo. */
@Injectable({
  providedIn: 'root'
})
export class MovimientoEspecialService {

  constructor(private http: HttpClient) { }

  devolver(devolucion: Devolucion): Observable<DevolucionResultado> {
    return this.http.post<MensajeResponse>(`${apiUrl()}/api/devoluciones`, devolucion).pipe(
      map(resp => resp.object as DevolucionResultado)
    );
  }

  darDeBaja(baja: Baja): Observable<BajaResultado> {
    return this.http.post<MensajeResponse>(`${apiUrl()}/api/bajas`, baja).pipe(
      map(resp => resp.object as BajaResultado)
    );
  }

  /** Solo ADMIN: corrige un conteo y deja la observación (RN19, RN31). */
  ajustar(ajuste: Ajuste): Observable<AjusteResultado> {
    return this.http.post<MensajeResponse>(`${apiUrl()}/api/ajustes`, ajuste).pipe(
      map(resp => resp.object as AjusteResultado)
    );
  }
}
