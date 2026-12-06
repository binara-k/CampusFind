import { Component } from '@angular/core';
import {
  NavigationEnd,
  Router,
  RouterOutlet
} from '@angular/router';
import { filter } from 'rxjs';

import { NavbarComponent } from './components/navbar/navbar';
import { FooterComponent } from './components/footer/footer';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterOutlet,
    NavbarComponent,
    FooterComponent
  ],
  template: `
    @if (!isAuthPage) {
      <app-navbar></app-navbar>
    }

    <main [class.auth-main]="isAuthPage">
      <router-outlet></router-outlet>
    </main>

    @if (!isAuthPage) {
      <app-footer></app-footer>
    }
  `,
  styles: [
    `
      :host {
        display: block;
        min-height: 100vh;
      }

      main {
        min-height: calc(100vh - 76px);
      }

      .auth-main {
        min-height: 100vh;
      }
    `
  ]
})
export class App {

  isAuthPage = false;

  constructor(private router: Router) {
    this.updatePageLayout(this.router.url);

    this.router.events
      .pipe(
        filter(
          (event): event is NavigationEnd =>
            event instanceof NavigationEnd
        )
      )
      .subscribe((event: NavigationEnd) => {
        this.updatePageLayout(event.urlAfterRedirects);
      });
  }

  private updatePageLayout(url: string): void {
    const currentPath =
      url.split('?')[0].split('#')[0];

    this.isAuthPage =
      currentPath === '/login' ||
      currentPath === '/register';
  }
}