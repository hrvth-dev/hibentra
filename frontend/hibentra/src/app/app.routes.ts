
import { Routes } from '@angular/router';

import {
  authGuard,
  guestGuard,
  adminGuard,
  staffGuard
} from '../auth/aurh.guard';

import { AuthPage } from '../pages/auth/auth';

import { DashboardLayout } from '../layouts/dashboard-layout/dashboard-layouts';
import { DashboardHome } from '../pages/dashboard-home/dashboard-home';

import { RoomsPage } from '../pages/rooms/room';
import { CategoriesPage } from '../pages/categories/categories';
import { TicketsPage } from '../pages/tickets/tickets';
import { AssignedTicketsPage } from '../pages/assigned-tickets/assigned-tickets';
import { UsersPage } from '../pages/users/users';

import { ProfilePage } from '../pages/profile/profile';

import { QrReportPage } from '../pages/room-qr-report/qr-report';

export const routes: Routes = [
  {
    path: 'auth',
    component: AuthPage,
    canActivate: [guestGuard]
  },

  {
    path: '',
    component: DashboardLayout,
    canActivate: [authGuard],
    canActivateChild: [authGuard],

    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'dashboard'
      },
      {
        path: 'dashboard',
        component: DashboardHome
      },
      {
        path: 'rooms',
        component: RoomsPage
      },
      {
        path: 'categories',
        component: CategoriesPage
      },
      {
        path: 'tickets',
        component: TicketsPage
      },
      {
        path: 'report/room/:roomId',
        component: QrReportPage,
        title: 'Hibabejelentés QR-kóddal – Hibentra'
      },
      {
        path: 'assigned',
        component: AssignedTicketsPage,
        canActivate: [staffGuard]
      },
      {
        path: 'users',
        component: UsersPage,
        canActivate: [adminGuard]
      },
      {
        path: 'profile',
        component: ProfilePage
      }
    ]
  },

  {
    path: '**',
    redirectTo: ''
  }
];