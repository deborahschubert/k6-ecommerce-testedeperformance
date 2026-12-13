import { products, generateUser } from '../helpers/data.js';
import { pickRandom, thinkTime } from '../helpers/utils.js';
import {
  register, login, listProducts, searchProducts, getProduct,
  getStock, addToCart, getCart, createOrder, listOrders,
} from '../helpers/api.js';

// Jornada de um cliente: cadastro -> login -> navega -> carrinho -> pedido
export function shoppingFlow(data) {
  const item = pickRandom(products);   // linha sorteada do arquivo JSON (SharedArray)
  const user = generateUser();         // dados únicos

  register(user);
  thinkTime();

  const token = login(user.email, user.password);  // token gerado aqui...
  if (!token) return;                              // sem token, não segue
  thinkTime();

  listProducts({ category: item.category, page: 1, limit: 10 });
  thinkTime();
  searchProducts(item.searchTerm);
  thinkTime();
  getProduct(item.productId);
  getStock(item.productId);
  thinkTime();

  addToCart(token, data.productId, item.quantity); // ...e reaproveitado aqui (e nas próximas)
  getCart(token);
  thinkTime();

  createOrder(token);
  listOrders(token);
  thinkTime();
}
