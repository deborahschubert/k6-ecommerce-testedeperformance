// MODELO FECHADO: a carga é definida pela quantidade de USUÁRIOS VIRTUAIS (VUs).
// Rodar: k6 run tests/closed-model.js
import { buildStages, buildThresholds } from '../config/config.js';
import { prepareData } from '../flows/setup.js';
import { shoppingFlow } from '../flows/shopping.js';

export const options = {
  scenarios: {
    closed_model: {
      executor: 'ramping-vus',        // sobe/desce a quantidade de VUs
      startVUs: 0,
      stages: buildStages(Number(__ENV.VUS || 10)),
      gracefulRampDown: '30s',
    },
  },
  thresholds: buildThresholds(),
};

export function setup() {
  return prepareData();
}

export default function (data) {
  shoppingFlow(data);
}
