import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SigninComponent } from './pages/signin/signin.component';
import { LoginGuard } from './service/auth/login.guard';
import { AuthGuard } from './service/auth/auth.guard';
import { SignupComponent } from './pages/signup/signup.component';

export const routes: Routes = [
  { path: 'convite', title: 'Dateca | Convite', loadComponent: () => import('./features/instituicao/presentation/convite.component').then(m => m.ConviteComponent) },
  { path: 'recuperar-senha', loadComponent: () => import('./pages/forgot-password/forgot-password.component').then(m => m.ForgotPasswordComponent) },
  {
    path: '',
    pathMatch: 'full',
    canMatch: [LoginGuard],
    title: 'DATECA | Simulados e caderno de erros',
    loadComponent: () => import('./pages/landing/landing.component').then(m => m.LandingComponent)
  },
  {
    path: 'login',
    component: SigninComponent,
    canMatch: [LoginGuard]
  },
  {
    path: 'cadastro',
    canMatch: [LoginGuard],
    component: SignupComponent
  },
  {
    path: 'client',
    pathMatch: 'full',
    redirectTo: 'client/dashboard'
  },
  {
    path: 'client',
    loadChildren: () => import('./pages/client/client.module').then((m) => m.ClientModule),
    canMatch: [AuthGuard]
  },

];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
