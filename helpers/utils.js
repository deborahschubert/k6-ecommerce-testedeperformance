import { sleep } from 'k6';
import { THINK_MIN, THINK_MAX } from '../config/config.js';

// THINK TIME: simula o usuário "pensando" entre uma ação e outra
export function thinkTime() {
  sleep(THINK_MIN + Math.random() * (THINK_MAX - THINK_MIN));
}

export function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

// Sufixo único: VU + iteração + horário + aleatório (nunca repete)
export function uniqueSuffix() {
  return `${__VU}-${__ITER}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
