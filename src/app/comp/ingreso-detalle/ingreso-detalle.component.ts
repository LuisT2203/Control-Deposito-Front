import { Component, OnInit } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Ingreso } from '../../model/ingreso';
import { IngresoService } from '../../service/ingreso.service';
import { mensajeError } from '../../utils/mensaje-error';

/**
 * Comprobante de un ingreso: la cabecera y los lotes que creó. Es el documento
 * al que apunta el kárdex cuando el movimiento es una entrada (RF09).
 */
@Component({
  selector: 'app-ingreso-detalle',
  standalone: true,
  imports: [DecimalPipe, RouterLink],
  templateUrl: './ingreso-detalle.component.html',
  styleUrl: './ingreso-detalle.component.css'
})
export class IngresoDetalleComponent implements OnInit {

  ingreso: Ingreso | null = null;
  cargando = false;
  error = '';

  constructor(
    private route: ActivatedRoute,
    private ingresoService: IngresoService
  ) { }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.cargando = true;
    this.ingresoService.detalle(id).subscribe({
      next: (ingreso) => {
        this.ingreso = ingreso;
        this.cargando = false;
      },
      error: (e) => {
        this.cargando = false;
        this.error = mensajeError(e, 'No se pudo abrir el ingreso.');
      }
    });
  }

  get total(): number {
    return (this.ingreso?.lotes ?? [])
      .reduce((suma, lote) => suma + lote.cantidad * lote.costoUnitario, 0);
  }
}
