/** Espelha `EvolucaoDTO` do backend. Taxas vão de 0 a 1 e são `null` em semanas sem respostas. */
export type Tendencia = 'SUBINDO' | 'ESTAVEL' | 'CAINDO' | 'INSUFICIENTE';

export interface SemanaDesempenho {
  /** Segunda-feira da semana, `YYYY-MM-DD`. */
  inicio: string;
  total: number;
  acertos: number;
  taxa: number | null;
}

export interface TopicoEvolucao {
  topico: string;
  total: number;
  acertos: number;
  taxa: number | null;
  alunos: number;
  tendencia: Tendencia;
  /** Diferença de taxa entre as 4 semanas recentes e as 4 anteriores. */
  variacao: number | null;
  semanas: SemanaDesempenho[];
}

export interface PontoFraco {
  topico: string;
  total: number;
  taxa: number;
  tendencia: Tendencia;
}

export interface Evolucao {
  semanaInicial: string;
  semanaFinal: string;
  /** `emBranco`: entregues sem resposta. Não entram em `respondidas` nem na taxa. */
  totais: { respondidas: number; acertos: number; taxa: number | null; emBranco?: number };
  topicos: TopicoEvolucao[];
  pontosFracos: PontoFraco[];
}
