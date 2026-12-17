import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';

@Component({
  selector: 'app-quiz-demo',
  templateUrl: './quiz-demo.component.html',
  styleUrl: './quiz-demo.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuizDemoComponent {
  readonly questoes = [
    {
      texto: 'Ana acertou 15 de 20 questões. Qual foi o percentual de acertos?',
      alternativas: ['15%', '25%', '60%', '75%'],
      correta: 3,
      explicacao: '15 ÷ 20 × 100 = 75%.',
    },
    {
      texto: 'Um simulado dura 1 hora e 20 minutos. Quanto tempo é isso em minutos?',
      alternativas: ['70', '80', '100', '120'],
      correta: 1,
      explicacao: 'Uma hora tem 60 minutos. Somando mais 20, temos 80 minutos.',
    },
    {
      texto: 'Você resolveu 12, 18 e 15 questões em três dias. Qual foi a média por dia?',
      alternativas: ['12', '14', '15', '18'],
      correta: 2,
      explicacao: 'Divida o total pelos três dias. (12 + 18 + 15) ÷ 3 = 15.',
    },
  ];
  readonly indice = signal(0);
  readonly atual = computed(() => this.questoes[this.indice()]);
  readonly resposta = signal<number | null>(null);
  readonly acertos = signal(0);
  readonly ultima = computed(() => this.indice() === this.questoes.length - 1);

  responder(opcao: number) {
    if (this.resposta() !== null) return;
    this.resposta.set(opcao);
    if (opcao === this.atual().correta) this.acertos.update(total => total + 1);
  }

  avancar() {
    this.resposta.set(null);
    if (this.ultima()) {
      this.indice.set(0);
      this.acertos.set(0);
    } else {
      this.indice.update(i => i + 1);
    }
  }
}
