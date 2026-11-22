import { DecimalPipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NgSelectModule } from '@ng-select/ng-select';
import { Ingreso, LineaIngreso } from '../../model/ingreso';
import { Producto } from '../../model/producto';
import { IngresoService } from '../../service/ingreso.service';
import { ProductoService } from '../../service/producto.service';
import { ToastService } from '../../service/toast.service';
import { mensajeError } from '../../utils/mensaje-error';

interface LineaForm {
  idProducto: number | null;
  cantidad: number | null;
  costoUnitario: number | null;
  fechaVencimiento: string;
}

@Component({
  selector: 'app-ingreso',
  standalone: true,
  imports: [FormsModule, DecimalPipe, RouterLink, NgSelectModule],
  templateUrl: './ingreso.component.html',
  styleUrl: './ingreso.component.css'
})
export class IngresoComponent implements OnInit {
  productos: Producto[] = [];
  lineas: LineaForm[] = [this.lineaVacia()];
  observacion = '';
  guardando = false;
  cargando = false;
  error = '';
  ultimo: Ingreso | null = null;

  constructor(
    private ingresoService: IngresoService,
    private productosService: ProductoService,
    private toast: ToastService
  ) { }

  ngOnInit(): void {
    this.cargando = true;
    this.productosService.listar(false).subscribe({
      next: (lista) => {
        this.productos = lista.filter(p => p.activo);
        this.cargando = false;
      },
      error: (e) => {
        this.cargando = false;
        this.error = mensajeError(e, 'No se pudieron cargar los productos.');
      }
    });
  }

  get total(): number {
    return this.lineas.reduce((suma, linea) =>
      suma + (Number(linea.cantidad) || 0) * (Number(linea.costoUnitario) || 0), 0);
  }

  get puedeAgregar(): boolean {
    return this.lineas.length < 20;
  }

  productoDe(linea: LineaForm): Producto | undefined {
    return this.productos.find(p => p.idProducto === Number(linea.idProducto));
  }

  exigeVencimiento(linea: LineaForm): boolean {
    return this.productoDe(linea)?.controlaVencimiento ?? false;
  }

  /** El ingreso siempre crea un lote nuevo: conviene que quien carga lo sepa. */
  avisoLote(linea: LineaForm): string {
    const producto = this.productoDe(linea);
    if (!producto) {
      return '';
    }
    const stock = Number(producto.stock) || 0;
    return stock > 0
      ? `Ya hay ${stock} ${producto.unidad} en stock. Este ingreso crea un lote nuevo.`
      : 'Sin saldo: este ingreso crea el primer lote.';
  }

  agregarLinea(): void {
    if (this.puedeAgregar) {
      this.lineas = [...this.lineas, this.lineaVacia()];
    }
  }

  quitarLinea(indice: number): void {
    if (this.lineas.length === 1) {
      this.lineas = [this.lineaVacia()];
      return;
    }
    this.lineas = this.lineas.filter((_, i) => i !== indice);
  }

  guardar(): void {
    if (this.guardando) {
      return;
    }
    this.error = '';
    const lineas: LineaIngreso[] = [];
    for (const linea of this.lineas) {
      if (!linea.idProducto) {
        this.error = 'Elegí el producto en todas las líneas.';
        return;
      }
      const producto = this.productoDe(linea);
      if (!linea.cantidad || Number(linea.cantidad) <= 0) {
        this.error = `La cantidad de ${producto?.nombre ?? 'la línea'} debe ser mayor que cero.`;
        return;
      }
      if (!linea.costoUnitario || Number(linea.costoUnitario) <= 0) {
        this.error = `El costo de ${producto?.nombre ?? 'la línea'} debe ser mayor que cero.`;
        return;
      }
      if (producto?.controlaVencimiento && !linea.fechaVencimiento) {
        this.error = `${producto.nombre} se controla por vencimiento: indicá la fecha.`;
        return;
      }
      lineas.push({
        idProducto: Number(linea.idProducto),
        cantidad: Number(linea.cantidad),
        costoUnitario: Number(linea.costoUnitario),
        fechaVencimiento: linea.fechaVencimiento || null
      });
    }

    this.guardando = true;
    this.ingresoService.registrar({ observacion: this.observacion.trim() || null, lineas }).subscribe({
      next: (guardado) => {
        this.guardando = false;
        this.ultimo = guardado;
        this.observacion = '';
        this.lineas = [this.lineaVacia()];
        this.toast.mostrar('Ingreso registrado');
      },
      error: (e) => {
        this.guardando = false;
        this.error = mensajeError(e, 'No se pudo registrar el ingreso.');
      }
    });
  }

  etiquetaLinea(linea: LineaForm, indice: number): string {
    const producto = this.productoDe(linea);
    return producto ? producto.nombre : `Línea ${indice + 1}`;
  }

  private lineaVacia(): LineaForm {
    return { idProducto: null, cantidad: null, costoUnitario: null, fechaVencimiento: '' };
  }
}
