import { SharedArray } from 'k6/data';
import { uniqueSuffix } from './utils.js';

// SHARED ARRAY (Data Driven Test): lê o arquivo externo UMA vez
// e compartilha a memória entre todos os usuários virtuais.
export const products = new SharedArray('products', function () {
  return JSON.parse(open('../data/products.json'));
});

// GERAÇÃO DINÂMICA DE DADOS: cada usuário cadastrado é único
export function generateUser() {
  const suffix = uniqueSuffix();
  return {
    name: `Usuario ${suffix}`,
    email: `user_${suffix}@teste.com`,
    password: 'senha123',
  };
}
