import { Routes } from '@angular/router';
import { adminGuard } from './admin.guard';
import { authGuard } from './auth.guard';
import { demoGuard } from './demo.guard';
import { AreasComponent } from './comp/areas/areas.component';
import { AreaFormComponent } from './comp/area-form/area-form.component';
import { AjustesComponent } from './comp/ajustes/ajustes.component';
import { BajasComponent } from './comp/bajas/bajas.component';
import { CambiarClaveComponent } from './comp/cambiar-clave/cambiar-clave.component';
import { ConsolidadoComponent } from './comp/consolidado/consolidado.component';
import { DevolucionesComponent } from './comp/devoluciones/devoluciones.component';
import { EntregaComponent } from './comp/entrega/entrega.component';
import { EntregasComponent } from './comp/entregas/entregas.component';
import { IngresoComponent } from './comp/ingreso/ingreso.component';
import { IngresoDetalleComponent } from './comp/ingreso-detalle/ingreso-detalle.component';
import { InventarioInicialComponent } from './comp/inventario-inicial/inventario-inicial.component';
import { InicioComponent } from './comp/inicio/inicio.component';
import { KardexComponent } from './comp/kardex/kardex.component';
import { LoginComponent } from './comp/login/login.component';
import { PeriodosComponent } from './comp/periodos/periodos.component';
import { ProductosComponent } from './comp/productos/productos.component';
import { ProductosImportarComponent } from './comp/productos-importar/productos-importar.component';
import { UsuariosComponent } from './comp/usuarios/usuarios.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'inicio' },
  { path: 'login', component: LoginComponent },
  { path: 'clave', component: CambiarClaveComponent, canActivate: [authGuard, demoGuard] },
  { path: 'inicio', component: InicioComponent, canActivate: [authGuard] },
  { path: 'productos', component: ProductosComponent, canActivate: [authGuard] },
  { path: 'productos/importar', component: ProductosImportarComponent, canActivate: [authGuard, adminGuard] },
  { path: 'productos/:id/kardex', component: KardexComponent, canActivate: [authGuard] },
  { path: 'ingresos', component: IngresoComponent, canActivate: [authGuard, adminGuard] },
  { path: 'ingresos/:id', component: IngresoDetalleComponent, canActivate: [authGuard] },
  { path: 'inventario-inicial', component: InventarioInicialComponent, canActivate: [authGuard, adminGuard] },
  { path: 'areas', component: AreasComponent, canActivate: [authGuard] },
  { path: 'areas/nueva', component: AreaFormComponent, canActivate: [authGuard, adminGuard] },
  { path: 'areas/:id/editar', component: AreaFormComponent, canActivate: [authGuard, adminGuard] },
  { path: 'entregas', component: EntregasComponent, canActivate: [authGuard] },
  { path: 'devoluciones', component: DevolucionesComponent, canActivate: [authGuard] },
  { path: 'entregas/nueva', component: EntregaComponent, canActivate: [authGuard] },
  { path: 'entregas/personal', component: EntregaComponent, canActivate: [authGuard], data: { modo: 'PERSONAL' } },
  { path: 'bajas', component: BajasComponent, canActivate: [authGuard] },
  { path: 'periodos', component: PeriodosComponent, canActivate: [authGuard] },
  { path: 'ajustes', component: AjustesComponent, canActivate: [authGuard, adminGuard] },
  { path: 'consolidado', component: ConsolidadoComponent, canActivate: [authGuard, adminGuard] },
  { path: 'usuarios', component: UsuariosComponent, canActivate: [authGuard, adminGuard, demoGuard] },
  { path: '**', redirectTo: 'inicio' }
];
