// ===== MÉTRICAS CUSTOMIZADAS =====
import { Trend, Counter, Rate } from 'k6/metrics';

export const loginDuration = new Trend('login_duration', true);              // tempo do login
export const createOrderDuration = new Trend('create_order_duration', true); // tempo de criar pedido
export const ordersCreated = new Counter('orders_created');                  // quantos pedidos foram criados
export const businessErrors = new Rate('failed_business_rules');             // % de falhas de regra de negócio
