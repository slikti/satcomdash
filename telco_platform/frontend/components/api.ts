// Умный базовый URL: берём из .env и гарантируем ровно ОДИН /api в конце
const RAW = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
// убираем хвостовые слэши
const BASE = RAW.replace(/\/+$/, "");
// если в .env уже есть /api — оставляем, если нет — добавляем
export const API = BASE.endsWith("/api") ? BASE : `${BASE}/api`;

// маленький helper для сборки URL-ов (на будущее)
export const api = (path = "") =>
  `${API}${path.startsWith("/") ? path : `/${path}`}`;
