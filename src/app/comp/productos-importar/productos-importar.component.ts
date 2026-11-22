import { DecimalPipe } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  PrevisualizacionProductos,
  ResultadoImportacionProductos
} from '../../model/importacion-producto';
import { ProductoService } from '../../service/producto.service';
import { ToastService } from '../../service/toast.service';
import { mensajeError } from '../../utils/mensaje-error';

/**
 * Alta de productos por Excel (W2): descarga de la plantilla, vista previa con
 * errores por fila y confirmación que crea cada producto con su lote inicial.
 * Solo ADMIN.
 */
@Component({
  selector: 'app-productos-importar',
  standalone: true,
  imports: [DecimalPipe, FormsModule, RouterLink],
  templateUrl: './productos-importar.component.html',
  styleUrl: './productos-importar.component.css'
})
export class ProductosImportarComponent {

  archivo: File | null = null;
  previa: PrevisualizacionProductos | null = null;
  resultado: ResultadoImportacionProductos | null = null;
  cargando = false;
  confirmando = false;
  descargando = false;
  error = '';

  constructor(
    private productosService: ProductoService,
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
    this.productosService.plantilla().subscribe({
      next: (blob) => {
        this.descargar(blob, 'plantilla-alta-productos.xlsx');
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
    this.productosService.previsualizarImportacion(this.archivo).subscribe({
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
    this.productosService.confirmarImportacion(this.archivo).subscribe({
      next: (resultado) => {
        this.confirmando = false;
        this.previa = null;
        this.resultado = resultado;
        this.toast.mostrar(`${resultado.productos} productos creados`);
      },
      error: (e) => {
        this.confirmando = false;
        this.error = mensajeError(e, 'No se pudieron crear los productos.');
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
}
