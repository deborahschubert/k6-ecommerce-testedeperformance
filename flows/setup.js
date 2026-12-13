import { ADMIN_EMAIL, ADMIN_PASSWORD } from '../config/config.js';
import { login, getCategories, createProduct } from '../helpers/api.js';

// Roda UMA vez antes do teste (função setup do k6).
// Faz login de admin e cria um produto com estoque enorme,
// para os pedidos do teste não falharem por falta de estoque.
export function prepareData() {
  const adminToken = login(ADMIN_EMAIL, ADMIN_PASSWORD);
  if (!adminToken) {
    throw new Error('Setup falhou no login do admin. A API está rodando? Confira ADMIN_EMAIL/ADMIN_PASSWORD.');
  }

  const categories = getCategories();
  const categoryId = categories.res.json('items.0.id');

  const created = createProduct(adminToken, {
    name: `Produto K6 ${Date.now()}`,
    categoryId: categoryId,
    price: 99.9,
    stock: 1000000,
  });
  if (!created.ok) throw new Error('Setup falhou ao criar o produto de teste.');

  // O que o setup retorna vira o parâmetro "data" das iterações
  return { productId: created.res.json('id') };
}
