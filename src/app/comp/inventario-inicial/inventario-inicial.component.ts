import { DecimalPipe } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Ingreso } from '../../model/ingreso';
import { PrevisualizacionInventario } from '../../model/inventario-inicial';
import { InventarioInicialService } from '../../service/inventario-inicial.service';
import { ToastService } from '../../service/toast.service';
import { mensajeError } from '../../utils/mensaje-error';

/**
 * Inventario inicial (RF11, ECUS-08): descarga de la plantilla, vista previa
 * con errores por fila y confirmación que crea el ingreso de apertura. Solo
 * ADMIN y una sola vez.
 */
@Component({
  selector: 'app-inventario-inicial',
  standalone: true,
  imports: [DecimalPipe, FormsModule, RouterLink],
  templateUrl: './inventario-inicial.component.html',
  styleUrl: './inventario-inicial.component.css'
})
export class InventarioInicialComponent {

  archivo: File | null = null;
  fecha = this.hoy();
  previa: PrevisualizacionInventario | null = null;
  resultado: Ingreso | null = null;
  cargando = false;
  confirmando = false;
  descargando = false;
  error = '';

  constructor(
    private inventarioService: InventarioInicialService,
    private toast: ToastService
  ) { }

  get nombreArchivo(): string {
    return this.archivo?.name ?? 'Ningún archivo elegido';
  }

  get puedeConfirmar(): boolean {
    return !!this.previa?.puedeConfirmar && !this.confirmando;
  }

  archivoCambio(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    this.archivo = input.files?.[0] ?? null;
    this.previa = null;
    this.resultado = null;
    this.error = '';
  }

  descargarPlantilla(): void {
    if (this.descargando) {
      return;
    }
    this.descargando = true;
    this.inventarioService.plantilla().subscribe({
      next: (blob) => {
        this.descargar(blob, 'plantilla-inventario-inicial.xlsx');
        this.descargando = false;
        this.toast.mostrar('Plantilla descargada');
      },
      error: (e) => {
        this.descargando = false;
        this.error = mensajeError(e, 'No se pudo descargar la plantilla.');
      }
    });
  }

  previsualizar(): void {
    if (!this.archivo) {
      this.error = 'Elegí el archivo de la plantilla.';
      return;
    }
    this.error = '';
    this.cargando = true;
    this.resultado = null;
    this.inventarioService.previsualizar(this.archivo).subscribe({
      next: (previa) => {
        this.previa = previa;
        this.cargando = false;
      },
      error: (e) => {
        this.cargando = false;
        this.previa = null;
        this.error = mensajeError(e, 'No se pudo leer el archivo.');
      }
    });
  }

  confirmar(): void {
    if (!this.archivo || !this.puedeConfirmar) {
      return;
    }
    this.error = '';
    this.confirmando = true;
    this.inventarioService.confirmar(this.archivo, this.fecha).subscribe({
      next: (ingreso) => {
        this.confirmando = false;
        this.previa = null;
        this.resultado = ingreso;
        this.toast.mostrar('Inventario inicial cargado');
      },
      error: (e) => {
        this.confirmando = false;
        this.error = mensajeError(e, 'No se pudo cargar el inventario inicial.');
      }
    });
  }

  private descargar(blob: Blob, nombre: string): void {
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  private hoy(): string {
    const hoy = new Date();
    return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
  }
}
