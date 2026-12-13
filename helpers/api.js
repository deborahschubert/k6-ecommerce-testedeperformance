// ===== FUNÇÕES QUE CHAMAM A API =====
// Cada função faz uma requisição, aplica CHECKS e marca a tag "endpoint".
import http from 'k6/http';
import { check } from 'k6';
import { BASE_URL } from '../config/config.js';
import { loginDuration, createOrderDuration, ordersCreated, businessErrors } from './metrics.js';

function headers(token) {
  const h = { 'Content-Type': 'application/json' };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

function request(method, path, opts) {
  const payload = opts.body ? JSON.stringify(opts.body) : null;
  const params = {
    headers: headers(opts.token),
    tags: { endpoint: opts.endpoint, name: opts.endpoint },
  };
  const res = http.request(method, `${BASE_URL}${path}`, payload, params);
  const expected = opts.expected || 200;
  // CHECK: confere se a resposta veio como esperado
  const ok = check(res, {
    [`${opts.endpoint}: status ${expected}`]: (r) => r.status === expected,
  });
  return { res, ok };
}

export function register(user) {
  return request('POST', '/auth/register', { endpoint: 'register', body: user, expected: 201 });
}

export function login(email, password) {
  const { res, ok } = request('POST', '/auth/login', {
    endpoint: 'login',
    body: { email, password },
  });
  loginDuration.add(res.timings.duration);
  if (!ok) return null;
  const token = res.json('token');
  check(token, { 'login: retornou token': (t) => !!t });
  return token || null;
}

export function listProducts(filters) {
  const query = [`page=${filters.page}`, `limit=${filters.limit}`];
  if (filters.category) query.push(`category=${encodeURIComponent(filters.category)}`);
  return request('GET', `/products?${query.join('&')}`, { endpoint: 'list_products' });
}

export function searchProducts(term) {
  return request('GET', `/search/products?q=${encodeURIComponent(term)}`, { endpoint: 'search_products' });
}

export function getProduct(id) {
  return request('GET', `/products/${id}`, { endpoint: 'get_product' });
}

export function getStock(id) {
  return request('GET', `/products/${id}/stock`, { endpoint: 'get_stock' });
}

export function addToCart(token, productId, quantity) {
  const r = request('POST', '/cart/items', {
    endpoint: 'add_to_cart', token, body: { productId, quantity }, expected: 201,
  });
  businessErrors.add(!r.ok);
  return r;
}

export function getCart(token) {
  return request('GET', '/cart', { endpoint: 'get_cart', token });
}

export function createOrder(token) {
  const r = request('POST', '/orders', { endpoint: 'create_order', token, expected: 201 });
  createOrderDuration.add(r.res.timings.duration);
  //if (!r.ok && __ITER < 5) console.warn(`create_order falhou: ${r.res.status} ${r.res.body}`);
  if (r.ok) ordersCreated.add(1);
  businessErrors.add(!r.ok);
  return r;
}

export function listOrders(token) {
  const r = request('GET', '/orders', { endpoint: 'list_orders', token });
  //if (!r.ok && __ITER < 5) console.warn(`list_orders falhou: ${r.res.status} ${r.res.body}`);
  return r;
}

// Usadas só no setup (admin)
export function getCategories() {
  return request('GET', '/categories', { endpoint: 'get_categories' });
}

export function createProduct(token, product) {
  return request('POST', '/products', { endpoint: 'create_product', token, body: product, expected: 201 });
}
