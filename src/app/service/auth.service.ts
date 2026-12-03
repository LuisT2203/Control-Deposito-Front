import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { apiUrl } from '../api-url';
import { AuthResponse } from '../model/auth';
import { Usuario } from '../model/usuario';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private baseURL = `${apiUrl()}/api/usuario`;

  constructor(private http: HttpClient) { }

  login(usuario: string, clave: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseURL}/login`, { usuario, clave }).pipe(
      tap(resp => this.guardar(resp))
    );
  }

  refresh(): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseURL}/refresh`, { refreshToken: this.getRefresh() }).pipe(
      tap(resp => this.guardar(resp))
    );
  }

  logout(): void {
    localStorage.removeItem('inv_token');
    localStorage.removeItem('inv_refresh');
    localStorage.removeItem('inv_usuario');
    localStorage.removeItem('inv_cambiar_clave');
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  hayRefresh(): boolean {
    return !!this.getRefresh();
  }

  getToken(): string | null {
    return localStorage.getItem('inv_token');
  }

  getUsuario(): string | null {
    return localStorage.getItem('inv_usuario');
  }

  esAdmin(): boolean {
    const t = this.getToken();
    if (!t) {
      return false;
    }
    try {
      const cuerpo = t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const datos = JSON.parse(atob(cuerpo)) as { tipo?: string };
      return datos?.tipo === 'admin';
    } catch {
      return false;
    }
  }

  private getRefresh(): string | null {
    return localStorage.getItem('inv_refresh');
  }

  /**
   * El servidor exige el cambio al primer ingreso o después de un reseteo (RNF04).
   * En la demo no: la cuenta es compartida y las claves son fijas.
   */
  debeCambiarClave(): boolean {
    if (environment.DEMO) {
      return false;
    }
    return localStorage.getItem('inv_cambiar_clave') === '1';
  }

  cambiarClavePropia(claveActual: string, claveNueva: string): Observable<Usuario> {
    return this.http.put<Usuario>(`${this.baseURL}/mi-clave`, { claveActual, claveNueva }).pipe(
      tap(() => this.marcarClaveCambiada())
    );
  }

  marcarClaveCambiada(): void {
    localStorage.removeItem('inv_cambiar_clave');
  }

  private guardar(resp: AuthResponse): void {
    localStorage.setItem('inv_token', resp.token);
    localStorage.setItem('inv_refresh', resp.refreshToken);
    localStorage.setItem('inv_usuario', resp.usuario);
    if (resp.debeCambiarClave) {
      localStorage.setItem('inv_cambiar_clave', '1');
    } else {
      localStorage.removeItem('inv_cambiar_clave');
    }
  }
}
