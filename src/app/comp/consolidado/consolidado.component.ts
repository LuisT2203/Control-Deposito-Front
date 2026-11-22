import { DecimalPipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Consolidado } from '../../model/consolidado';
import { ConsolidadoService } from '../../service/consolidado.service';
import { ToastService } from '../../service/toast.service';
import { mensajeError } from '../../utils/mensaje-error';

/**
 * Consolidado mensual (ECUS-13): consumo y gasto por producto y por área, con
 * la comparación del mes anterior y la descarga en Excel. Solo ADMIN.
 */
@Component({
  selector: 'app-consolidado',
  standalone: true,
  imports: [DecimalPipe],
  templateUrl: './consolidado.component.html',
  styleUrl: './consolidado.component.css'
})
export class ConsolidadoComponent implements OnInit {

  mes = this.mesActual();
  consolidado: Consolidado | null = null;
  cargando = false;
  exportando = false;
  error = '';

  constructor(
    private consolidadoService: ConsolidadoService,
    private toast: ToastService
  ) { }

  get nombreMes(): string {
    if (!this.mes) {
      return '';
    }
    const [anio, mes] = this.mes.split('-').map(Number);
    const texto = new Date(anio, mes - 1, 1).toLocaleDateString('es', {
      month: 'long',
      year: 'numeric'
    });
    return texto.charAt(0).toUpperCase() + texto.slice(1);
  }

  get sinMovimientos(): boolean {
    return !this.cargando && !!this.consolidado
      && !this.consolidado.productos.length
      && !this.consolidado.areas.length;
  }

  ngOnInit(): void {
    this.cargar();
  }

  cambiarMes(delta: number): void {
    const [anio, mes] = this.mes.split('-').map(Number);
    const fecha = new Date(anio, mes - 1 + delta, 1);
    this.mes = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}`;
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.error = '';
    this.consolidadoService.listar(this.mes).subscribe({
      next: (consolidado) => {
        this.consolidado = consolidado;
        this.cargando = false;
      },
      error: (e) => {
        this.cargando = false;
        this.error = mensajeError(e, 'No se pudo cargar el consolidado.');
      }
    });
  }

  exportar(): void {
    if (this.exportando) {
      return;
    }
    this.exportando = true;
    this.consolidadoService.exportar(this.mes).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.download = `consolidado-${this.mes}.xlsx`;
        enlace.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        this.exportando = false;
        this.toast.mostrar('Excel descargado');
      },
      error: (e) => {
        this.exportando = false;
        this.error = mensajeError(e, 'No se pudo descargar el Excel.');
      }
    });
  }

  private mesActual(): string {
    const hoy = new Date();
    return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`;
  }
}
