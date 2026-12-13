// MODELO ABERTO: a carga é definida por THROUGHPUT (iterações por segundo),
// independente de quantos VUs sejam necessários.
// Rodar: k6 run tests/open-model.js
import { buildStages, buildThresholds } from '../config/config.js';
import { prepareData } from '../flows/setup.js';
import { shoppingFlow } from '../flows/shopping.js';

export const options = {
  scenarios: {
    open_model: {
      executor: 'ramping-arrival-rate', // sobe/desce a taxa de chegada
      startRate: 1,
      timeUnit: '1s',                    // taxa = iterações por segundo
      preAllocatedVUs: 20,
      maxVUs: Number(__ENV.MAX_VUS || 150),
      stages: buildStages(Number(__ENV.RATE || 5)),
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
