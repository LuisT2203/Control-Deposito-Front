import { Component } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ToastComponent } from './comp/toast/toast.component';
import { AuthService } from './service/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ToastComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {

  constructor(public auth: AuthService, private router: Router) { }

  get dentro(): boolean {
    return this.auth.isLoggedIn();
  }

  salir(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
