import { Routes } from '@angular/router';
import { adminGuard } from './admin.guard';
import { authGuard } from './auth.guard';
import { AreasComponent } from './comp/areas/areas.component';
import { InicioComponent } from './comp/inicio/inicio.component';
import { LoginComponent } from './comp/login/login.component';
import { ProductosComponent } from './comp/productos/productos.component';
import { UsuariosComponent } from './comp/usuarios/usuarios.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'inicio' },
  { path: 'login', component: LoginComponent },
  { path: 'inicio', component: InicioComponent, canActivate: [authGuard] },
  { path: 'productos', component: ProductosComponent, canActivate: [authGuard] },
  { path: 'areas', component: AreasComponent, canActivate: [authGuard] },
  { path: 'usuarios', component: UsuariosComponent, canActivate: [authGuard, adminGuard] },
  { path: '**', redirectTo: 'inicio' }
];
