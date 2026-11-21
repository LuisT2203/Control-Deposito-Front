export interface Usuario {
  id?: number;
  usuario: string;
  estado: boolean;
  debeCambiarClave?: boolean;
  rol: string;
}
