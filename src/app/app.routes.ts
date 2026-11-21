import { Routes } from '@angular/router';
import { adminGuard } from './admin.guard';
import { authGuard } from './auth.guard';
import { AreasComponent } from './comp/areas/areas.component';
import { BajasComponent } from './comp/bajas/bajas.component';
import { EntregaComponent } from './comp/entrega/entrega.component';
import { EntregasComponent } from './comp/entregas/entregas.component';
import { IngresoComponent } from './comp/ingreso/ingreso.component';
import { IngresoDetalleComponent } from './comp/ingreso-detalle/ingreso-detalle.component';
import { InicioComponent } from './comp/inicio/inicio.component';
import { KardexComponent } from './comp/kardex/kardex.component';
import { LoginComponent } from './comp/login/login.component';
import { ProductosComponent } from './comp/productos/productos.component';
import { UsuariosComponent } from './comp/usuarios/usuarios.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'inicio' },
  { path: 'login', component: LoginComponent },
  { path: 'inicio', component: InicioComponent, canActivate: [authGuard] },
  { path: 'productos', component: ProductosComponent, canActivate: [authGuard] },
  { path: 'productos/:id/kardex', component: KardexComponent, canActivate: [authGuard] },
  { path: 'ingresos', component: IngresoComponent, canActivate: [authGuard, adminGuard] },
  { path: 'ingresos/:id', component: IngresoDetalleComponent, canActivate: [authGuard] },
  { path: 'areas', component: AreasComponent, canActivate: [authGuard] },
  { path: 'entregas', component: EntregasComponent, canActivate: [authGuard] },
  { path: 'entregas/nueva', component: EntregaComponent, canActivate: [authGuard] },
  { path: 'entregas/personal', component: EntregaComponent, canActivate: [authGuard], data: { modo: 'PERSONAL' } },
  { path: 'bajas', component: BajasComponent, canActivate: [authGuard] },
  { path: 'usuarios', component: UsuariosComponent, canActivate: [authGuard, adminGuard] },
  { path: '**', redirectTo: 'inicio' }
];
