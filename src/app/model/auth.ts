export interface AuthResponse {
  token: string;
  refreshToken: string;
  tipo: string;
  usuario: string;
  /** El servidor pide elegir una clave nueva antes de seguir (RNF04). */
  debeCambiarClave?: boolean;
}
