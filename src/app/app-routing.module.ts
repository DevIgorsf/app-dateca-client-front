import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SigninComponent } from './pages/signin/signin.component';
import { LoginGuard } from './service/auth/login.guard';
import { AuthGuard } from './service/auth/auth.guard';
import { SignupComponent } from './pages/signup/signup.component';

export const routes: Routes = [
  { path: 'convite', title: 'DATECA | Convite', loadComponent: () => import('./features/instituicao/presentation/convite.component').then(m => m.ConviteComponent) },
  { path: 'recuperar-senha', title: 'DATECA | Recuperar senha', loadComponent: () => import('./pages/forgot-password/forgot-password.component').then(m => m.ForgotPasswordComponent) },
  {
    path: '',
    pathMatch: 'full',
    canMatch: [LoginGuard],
    title: 'DATECA | Simulados e caderno de erros',
    loadComponent: () => import('./pages/landing/landing.component').then(m => m.LandingComponent)
  },
  {
    path: 'login',
    title: 'DATECA | Entrar',
    component: SigninComponent,
    canMatch: [LoginGuard]
  },
  {
    path: 'cadastro',
    canMatch: [LoginGuard],
    title: 'DATECA | Criar conta',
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
  {
    path: '**',
    title: 'DATECA | Página não encontrada',
    data: { publica: true },
    loadComponent: () => import('./pages/nao-encontrada/nao-encontrada.component').then(m => m.NaoEncontradaComponent)
  },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
