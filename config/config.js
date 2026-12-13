// ===== CONFIGURAÇÃO CENTRAL =====
// Variáveis de ambiente (__ENV): permitem mudar valores sem editar o código.
// Exemplo: k6 run -e BASE_URL=http://localhost:3000 -e VUS=20 tests/closed-model.js
export const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
export const ADMIN_EMAIL = __ENV.ADMIN_EMAIL || 'admin@ecommerce.local';
export const ADMIN_PASSWORD = __ENV.ADMIN_PASSWORD || '123456';

// SLO do trabalho: latência de até 400 ms
export const SLO_MS = Number(__ENV.SLO_MS || 400);

// Think time (pausa entre ações, em segundos)
export const THINK_MIN = Number(__ENV.THINK_MIN || 0.5);
export const THINK_MAX = Number(__ENV.THINK_MAX || 1.5);

// Duração de cada fase da carga
const RAMP_UP = __ENV.RAMP_UP || '30s';
const HOLD = __ENV.HOLD || '1m';
const RAMP_DOWN = __ENV.RAMP_DOWN || '30s';

// Nomes das tags dos endpoints (usadas para medir cada endpoint separadamente)
export const ENDPOINTS = [
  'register', 'login', 'list_products', 'search_products', 'get_product',
  'get_stock', 'add_to_cart', 'get_cart', 'create_order', 'list_orders',
];

// STAGES: rampup (sobe), carga estável (mantém) e rampdown (desce)
export function buildStages(target) {
  return [
    { duration: RAMP_UP, target: target },   // rampup
    { duration: HOLD, target: target },      // carga constante
    { duration: RAMP_DOWN, target: 0 },      // rampdown
  ];
}

// THRESHOLDS: critérios que fazem o teste passar ou falhar
export function buildThresholds() {
  const thresholds = {
    http_req_failed: ['rate<0.05'],                   // menos de 5% de erros HTTP
    http_req_duration: [`p(95)<${SLO_MS}`],           // 95% das requisições abaixo de 400 ms
    checks: ['rate>0.95'],                            // 95% dos checks devem passar
    login_duration: [`p(95)<${SLO_MS}`],              // métrica customizada
    create_order_duration: [`p(95)<${SLO_MS}`],       // métrica customizada
    failed_business_rules: ['rate<0.05'],             // métrica customizada
  };
  // Um threshold por endpoint: mostra quais endpoints estouram os 400 ms (bônus!)
  ENDPOINTS.forEach((name) => {
    thresholds[`http_req_duration{endpoint:${name}}`] = [`p(95)<${SLO_MS}`];
  });
  return thresholds;
}
