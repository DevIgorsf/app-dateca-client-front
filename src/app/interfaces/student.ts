export interface Student {
  id: number;
  registrationNumber: number;
  name: string;
  phone: string;
  email: string;
  points?: number;
  semester: number;
  /** Verdadeiro quando o aluno saiu dos rankings: só ele vê a própria posição. */
  rankingOculto?: boolean;
}
