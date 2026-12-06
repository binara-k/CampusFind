import { Routes } from '@angular/router';

import { HomeComponent } from './pages/home/home';
import { LoginComponent } from './pages/login/login';
import { RegisterComponent } from './pages/register/register';

import { ReportLostComponent } from './pages/report-lost/report-lost';
import { ReportFoundComponent } from './pages/report-found/report-found';

import { LostItemsComponent } from './pages/lost-items/lost-items';
import { FoundItemsComponent } from './pages/found-items/found-items';
import { ReturnedItemsComponent } from './pages/returned-items/returned-items';
import { StatisticsComponent } from './pages/statistics/statistics';

import { ItemDetailsComponent } from './pages/item-details/item-details';
import { ClaimComponent } from './pages/claim/claim';

import { MyClaimsComponent } from './pages/my-claims/my-claims';
import { MyReportsComponent } from './pages/my-reports/my-reports';
import { EditReportComponent } from './pages/edit-report/edit-report';

import { NotificationsComponent } from './pages/notifications/notifications';
import { ProfileComponent } from './pages/profile/profile';
import { SettingsComponent } from './pages/settings/settings';
import { AdminComponent } from './pages/admin/admin';

export const routes: Routes = [

  {
    path: '',
    component: HomeComponent
  },

  {
    path: 'login',
    component: LoginComponent
  },

  {
    path: 'register',
    component: RegisterComponent
  },

  {
    path: 'report-lost',
    component: ReportLostComponent
  },

  {
    path: 'report-found',
    component: ReportFoundComponent
  },

  {
    path: 'lost-items',
    component: LostItemsComponent
  },

  {
    path: 'found-items',
    component: FoundItemsComponent
  },

  {
    path: 'returned-items',
    component: ReturnedItemsComponent
  },

  {
    path: 'statistics',
    component: StatisticsComponent
  },

  {
    path: 'item/:type/:id',
    component: ItemDetailsComponent
  },

  {
    path: 'claim/:id',
    component: ClaimComponent
  },

  {
    path: 'my-claims',
    component: MyClaimsComponent
  },

  {
    path: 'my-reports',
    component: MyReportsComponent
  },

  {
    path: 'edit-report/:type/:id',
    component: EditReportComponent
  },

  {
    path: 'notifications',
    component: NotificationsComponent
  },

  {
    path: 'profile',
    component: ProfileComponent
  },

  {
    path: 'settings',
    component: SettingsComponent
  },

  {
    path: 'admin',
    component: AdminComponent
  },

  {
    path: '**',
    redirectTo: ''
  }

];