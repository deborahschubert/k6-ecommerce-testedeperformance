# Testes de Performance com K6: E-commerce Performance Lab API

Projeto de testes de performance com k6 sobre a API de eCommerce para matéria de Automação de Testes de Performance (`http://localhost:3000`). A jornada testada simula um cliente: **cadastro → login → navegação (listar, buscar, detalhar produto) → carrinho → pedido**.

## Como executar

1. Suba a API do Ecommerce (`npm install` e `npm start` na pasta dela).
2. Instale o k6 (https://k6.io) e confira com `k6 version`.
3. Na pasta deste projeto:

```bash
# Modelo fechado (usuários virtuais)
k6 run tests/closed-model.js

# Modelo aberto (throughput)
k6 run tests/open-model.js

# Com variáveis de ambiente
k6 run -e BASE_URL=http://localhost:3000 -e VUS=20 tests/closed-model.js
k6 run -e RATE=10 -e MAX_VUS=200 tests/open-model.js
```

Variáveis disponíveis: `BASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SLO_MS`, `THINK_MIN`,
`THINK_MAX`, `RAMP_UP`, `HOLD`, `RAMP_DOWN`, `VUS` (modelo fechado), `RATE` e `MAX_VUS` (modelo aberto).

## Estrutura

```
config/config.js        URL, SLO, stages, thresholds, variáveis de ambiente
data/products.json      massa de dados externa (Data Driven)
helpers/api.js          funções que chamam cada endpoint + checks
helpers/data.js         SharedArray + geração de usuários únicos
helpers/metrics.js      métricas customizadas
helpers/utils.js        think time e utilitários
flows/setup.js          lógica da função setup
flows/shopping.js       jornada do cliente
tests/closed-model.js   cenário com modelo fechado
tests/open-model.js     cenário com modelo aberto
```

## Onde cada conceito foi aplicado

| Conceito | Onde | Como |
|---|---|---|
| **Rampup e Rampdown (stages)** | `config/config.js`, função `buildStages` | 3 estágios: sobe até o alvo (rampup), mantém, e desce até 0 (rampdown). Usada nos dois testes em `options.scenarios.*.stages`. |

| **Think Time (sleep)** | `helpers/utils.js`, função `thinkTime` | Chama `sleep()` com tempo aleatório entre `THINK_MIN` e `THINK_MAX`. É chamada entre as ações em `flows/shopping.js`. |

| **Checks** | `helpers/api.js`, função `request` | Cada requisição valida o status esperado com `check()`. Também há o check `login: retornou token` na função `login`. |

| **Thresholds** | `config/config.js`, função `buildThresholds` | `http_req_duration p(95)<400`, `http_req_failed rate<0.05`, `checks rate>0.95`, thresholds das métricas customizadas e um threshold de latência por endpoint (tag `endpoint`). |

| **Geração dinâmica de dados** | `helpers/data.js` (`generateUser`) e `helpers/utils.js` (`uniqueSuffix`) | O e-mail do usuário usa VU + iteração + timestamp + sufixo aleatório, então nunca se repete. Também o produto criado no setup usa `Date.now()` no nome. |

| **Reaproveitamento de dados de outra request** | `flows/shopping.js` | O `token` retornado pelo login é usado em carrinho, pedido e listagem de pedidos. No setup, o `id` do produto criado é reaproveitado no carrinho. |

| **Variáveis de ambiente** | `config/config.js` (`__ENV`) e `tests/*.js` (`VUS`, `RATE`, `MAX_VUS`) | URL, credenciais, SLO, think time, durações e tamanho da carga mudam sem editar o código. |

| **SharedArray (Data Driven)** | `helpers/data.js`, variável `products` | Lê `data/products.json` uma única vez, compartilhado entre os VUs. Em `flows/shopping.js` uma linha é sorteada por iteração (produto, termo de busca, categoria, quantidade). |

| **Função setup** | `flows/setup.js` (`prepareData`), chamada em `export function setup()` dos dois testes | Faz login do admin, busca uma categoria e cria um produto com estoque alto. Retorna o `productId` para as iterações. |

| **Métricas customizadas** | `helpers/metrics.js` | `login_duration` (Trend), `create_order_duration` (Trend), `orders_created` (Counter) e `failed_business_rules` (Rate). Alimentadas em `helpers/api.js`. |

| **Modelo fechado** | `tests/closed-model.js` | Executor `ramping-vus`: a carga é controlada pela quantidade de usuários virtuais. |

| **Modelo aberto** | `tests/open-model.js` | Executor `ramping-arrival-rate`: a carga é controlada pelo throughput (iterações por segundo), com `preAllocatedVUs` e `maxVUs`. |

| **Modularização** | Pastas `config/`, `helpers/`, `flows/`, `tests/` | Os testes só definem a carga e importam o fluxo, os helpers e a configuração. Nada é duplicado entre os dois cenários. |

## SLO e endpoints lentos / com erro (bônus)

SLO adotado: **latência p(95) de até 400 ms** (`SLO_MS`). Cada endpoint tem tag e threshold próprios, então o resumo do k6 mostra qual deles estoura o SLO. Os erros aparecem nos checks e em `http_req_failed`. As execuções que cruzam thresholds são esperadas: elas revelam os defeitos da API.

### Endpoints com erro (503)

| Endpoint | Resultado | Evidência |
|---|---|---|
| **POST /orders** | Retorna `503 {"error":"Falha temporária ao processar a solicitação"}` na maior parte das chamadas, mesmo com carga baixa | Modelo fechado (10 VUs): 78/127 e 87/127 falhas (61% e 69%). Modelo aberto: 336/374 (90%) com 4 it/s, 566/641 (88%) com 8 it/s, 1735/1931 (90%) com 30 it/s |
| **GET /orders** | Retorna o mesmo 503, e o erro aumenta conforme a carga | 0% com 10 VUs; 45/374 (12%) com 4 it/s; 247/641 (39%) com 8 it/s; 1459/1931 (76%) com 30 it/s |

### Endpoints lentos

| Endpoint | Resultado | Evidência (p95) |
|---|---|---|
| **GET /products** | O mais lento do fluxo. Tem um piso de ~60 ms mesmo sem carga (os endpoints simples respondem em 1–2 ms) e degrada muito mais rápido que os outros | 257 ms com 4 it/s; 2,59 s com 8 it/s (SLO de 400 ms violado); 3,99 s com 30 it/s |
| **GET /search/products** | Mesmo padrão de lentidão | 105 ms com 4 it/s; 3,45 s com 8 it/s; 3,32 s com 30 it/s |

Observação: com 8 e 30 it/s a máquina local também ficou sobrecarregada (aviso "Insufficient VUs" e iterações descartadas), por isso todos os endpoints pioraram nessas cargas. A comparação relevante é que `GET /products` e `GET /search/products` degradam muito mais que os demais.

### Execuções realizadas

| Execução | Comando | Prints em `results/` |
|---|---|---|
| Modelo fechado, 10 VUs | `k6 run tests/closed-model.js` | sem print (resultado registrado no terminal) |
| Modelo aberto, 4 it/s | `k6 run -e RATE=4 -e MAX_VUS=200 -e THINK_MIN=0.1 -e THINK_MAX=0.3 tests/open-model.js` | `aberto-4its-a.png`, `aberto-4its-b.png`, `aberto-4its-c.png` |
| Modelo aberto, 8 it/s | `k6 run -e RATE=8 -e MAX_VUS=200 -e THINK_MIN=0.1 -e THINK_MAX=0.3 tests/open-model.js` | `aberto-8its-a.png`, `aberto-8its-b.png`, `aberto-8its-c.png` |
| Modelo aberto, 30 it/s | `k6 run -e RATE=30 -e MAX_VUS=300 -e THINK_MIN=0.1 -e THINK_MAX=0.3 tests/open-model.js` | `aberto-30its-a.png`, `aberto-30its-b.png`, `aberto-30its-c.png` |

Os prints dos resumos estão na pasta `results/`. Em cada execução, o sufixo `-a`, `-b`, `-c` indica a ordem em que o resumo do k6 aparece no terminal (THRESHOLDS e depois TOTAL RESULTS).
