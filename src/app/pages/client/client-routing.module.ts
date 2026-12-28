import { NgModule, inject } from '@angular/core';
import { UserService } from '../../service/auth/user.service';
import { map, take } from 'rxjs';
import { environment } from 'src/environments/environment';
import { ActivatedRouteSnapshot, Router, RouterModule, Routes } from '@angular/router';
import { DashboardComponent } from './dashboard/dashboard.component';
import { ClientComponent } from './client.component';
import { QuestionComponent } from './question/question.component';
import { QuestionRespostaComponent } from './question-resposta/question-resposta.component';
import { ProfileComponent } from './profile/profile.component';
import { PontuacaoComponent } from './pontuacao/pontuacao.component';
import { AdicionarComponent } from './adicionar/adicionar.component';
import { CriarProvaComponent } from './criar-prova/criar-prova.component';
import { NovaProvaComponent } from './nova-prova/nova-prova.component';
import { MinhasProvasComponent } from './minhas-provas/minhas-provas.component';
import { VisualizarProvaComponent } from './visualizar-prova/visualizar-prova.component';


function abrirPainel(route: ActivatedRouteSnapshot) {
  const router = inject(Router);
  return inject(UserService).retornaUsuario().pipe(take(1), map(user => {
      if (user?.role !== 'ADMIN' && user?.role !== 'PROFESSOR') return router.parseUrl('/client/dashboard');
      const id = route.paramMap.get('jobId');
      const caminho = id ? '/admin/importacao/' + encodeURIComponent(id) + '/revisao' : '/admin/importacao';
      window.location.replace(environment.painelUrl + caminho);
      return false;
    }));
}

const routes: Routes = [
  {
    path: '',
    component: ClientComponent,
    children: [
      {
        path: 'revisoes',
        title: 'DATECA | Correções',
        loadComponent: () => import('./revisoes/revisoes.component').then(m => m.RevisoesComponent),
      },
      {
        path: 'plano',
        title: 'DATECA | Meu plano',
        loadComponent: () => import('../../features/plano/presentation/meu-plano.component').then(m => m.MeuPlanoComponent),
      },
      {
        path: 'ao-vivo',
        title: 'DATECA | Aula ao vivo',
        loadComponent: () => import('../../features/ao-vivo/presentation/aula-ao-vivo.component').then(m => m.AulaAoVivoComponent),
      },
      {
        path: 'duelo',
        title: 'DATECA | Duelo ao vivo',
        loadComponent: () => import('../../features/duelo/presentation/duelo.component').then(m => m.DueloComponent),
      },
      {
        path: 'turmas',
        title: 'DATECA | Turmas',
        loadComponent: () => import('../../features/turmas/presentation/turmas.component').then(m => m.TurmasComponent),
      },
      {
        path: 'dashboard',
        component: DashboardComponent,
      },
      {
        path: 'notificacoes',
        title: 'DATECA | Notificações',
        loadComponent: () => import('../../features/avisos/presentation/notificacoes.component').then(m => m.NotificacoesComponent),
      },
      {
        path: 'notificacoes/configurar',
        title: 'DATECA | Configurar notificações',
        loadComponent: () => import('../../features/avisos/presentation/configurar-avisos.component').then(m => m.ConfigurarAvisosComponent),
      },
      {
        path: 'perfil',
        component: ProfileComponent,
      },
      {
        path: 'quizz',
        component: QuestionComponent,
      },
      {
        path: 'quizz/resposta',
        component: QuestionRespostaComponent,
      },
      {
        path: 'adicionar',
        component: AdicionarComponent,
      },
      {
        path: 'pontuacao',
        component: PontuacaoComponent,
      },
      {
        path: 'evolucao',
        title: 'Dateca | Minha evolução',
        loadComponent: () => import('./evolucao/evolucao.component').then(m => m.EvolucaoComponent),
      },
      {
        path: 'caderno',
        title: 'Dateca | Caderno de erros',
        loadComponent: () => import('./caderno/caderno.component').then(m => m.CadernoComponent),
      },
      {
        path: 'caderno/revisar',
        title: 'Dateca | Revisões de hoje',
        loadComponent: () => import('./caderno/revisao.component').then(m => m.RevisaoComponent),
      },
      {
        path: 'progresso',
        title: 'Dateca | Meu progresso',
        loadComponent: () => import('./progresso/progresso.component').then(m => m.ProgressoComponent),
      },
      {
        path: 'simulados',
        title: 'Dateca | Simulados',
        loadComponent: () => import('./simulados/simulados.component').then(m => m.SimuladosComponent),
      },
      {
        path: 'simulados/:id',
        title: 'Dateca | Simulado',
        loadComponent: () => import('./simulados/simulado.component').then(m => m.SimuladoComponent),
      },
      {
        path: 'provas',
        component: MinhasProvasComponent,
      },
      {
        path: 'provas/disponiveis',
        component: MinhasProvasComponent,
        data: { publicas: true },
      },
      {
        path: 'provas/responder/:id',
        loadComponent: () => import('../../features/prova/presentation/responder-prova.component').then(m => m.ResponderProvaComponent),
      },
      {
        path: 'provas/criar',
        component: NovaProvaComponent,
      },
      {
        path: 'provas/criar/manual',
        component: CriarProvaComponent,
      },
      {
        path: 'provas/editar/:id',
        component: CriarProvaComponent,
      },
      {
        path: 'provas/visualizar/:id',
        component: VisualizarProvaComponent,
      },
      {
        path: 'importacao',
        canActivate: [abrirPainel],
        children: [],
      },
      {
        path: 'importacao/:jobId/revisao',
        canActivate: [abrirPainel],
        children: [],
      },
    ]
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ClientRoutingModule { }
