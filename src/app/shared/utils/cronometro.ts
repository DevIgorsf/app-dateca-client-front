import { DestroyRef, computed, signal } from '@angular/core';

/** Avisos lidos por leitor de tela quando o tempo restante cruza estes limites. */
const AVISOS_MS = [5 * 60_000, 60_000];

/**
 * Contagem regressiva até um prazo do servidor.
 *
 * O prazo é convertido para o relógio local pelo desvio entre `agora` (do servidor) e `Date.now()`, então um
 * relógio do aluno adiantado ou atrasado não muda o tempo que ele tem. O servidor aceita o envio até uma
 * tolerância depois do prazo e, passado isso, envia sozinho o rascunho salvo.
 */
export class Cronometro {
  /** Milissegundos restantes; null quando não há limite. */
  readonly restanteMs = signal<number | null>(null);
  readonly texto = computed(() => {
    const ms = this.restanteMs();
    return ms === null ? '' : formatarTempo(ms);
  });
  /** Último aviso para leitor de tela ("Faltam 5 minutos"). */
  readonly aviso = signal('');

  private fimLocal = 0;
  private intervalo: ReturnType<typeof setInterval> | null = null;
  private avisosDados = new Set<number>();
  private destruido = false;

  constructor(destroyRef: DestroyRef, private readonly aoZerar: () => void) {
    destroyRef.onDestroy(() => {
      this.destruido = true;
      this.parar();
    });
  }

  iniciar(prazo: string | null, agoraServidor: string): void {
    this.parar();
    // Prazo que chega depois de sair da tela não pode contar nem disparar o envio.
    if (this.destruido) return;
    if (!prazo) {
      this.restanteMs.set(null);
      return;
    }
    const desvio = Date.parse(agoraServidor) - Date.now();
    this.fimLocal = Date.parse(prazo) - desvio;
    this.avisosDados = new Set(AVISOS_MS.filter(limite => this.fimLocal - Date.now() <= limite));
    this.contar();
  }

  /** Volta a contar até o mesmo prazo depois de `parar`. Sem prazo ou com o tempo já esgotado, não faz nada. */
  retomar(): void {
    if (this.restanteMs() && this.intervalo === null && !this.destruido) this.contar();
  }

  parar(): void {
    if (this.intervalo !== null) {
      clearInterval(this.intervalo);
      this.intervalo = null;
    }
  }

  private contar(): void {
    this.tick();
    if (this.restanteMs() !== 0) {
      this.intervalo = setInterval(() => this.tick(), 1000);
    }
  }

  private tick(): void {
    const restante = Math.max(0, this.fimLocal - Date.now());
    this.restanteMs.set(restante);
    for (const limite of AVISOS_MS) {
      if (restante <= limite && !this.avisosDados.has(limite)) {
        this.avisosDados.add(limite);
        this.aviso.set(`Faltam ${limite / 60_000} minuto${limite === 60_000 ? '' : 's'}.`);
      }
    }
    if (restante === 0) {
      this.parar();
      this.aoZerar();
    }
  }
}

/** 75_000 → "01:15"; 3_725_000 → "1:02:05". */
export function formatarTempo(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const horas = Math.floor(total / 3600);
  const minutos = Math.floor((total % 3600) / 60);
  const segundos = total % 60;
  const mmss = `${String(minutos).padStart(2, '0')}:${String(segundos).padStart(2, '0')}`;
  return horas > 0 ? `${horas}:${mmss}` : mmss;
}

/** "2026-12-16T00:00:00" (Brasília, sem fuso) → "16/12/2026 às 00:00". */
export function formatarDataHoraLocal(valor: string | null): string {
  if (!valor) return '';
  const [data, hora = '00:00'] = valor.split('T');
  const [ano, mes, dia] = data.split('-');
  return `${dia}/${mes}/${ano} às ${hora.slice(0, 5)}`;
}
