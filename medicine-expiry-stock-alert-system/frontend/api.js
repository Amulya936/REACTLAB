import axios from "axios";

const apiOrigin = (import.meta.env.VITE_API_URL || "").trim().replace(/\/$/, "");
const baseURL = apiOrigin ? `${apiOrigin}/api` : "/api";

const api = axios.create({ baseURL });

api.interceptors.request.use(config => {
  const token = localStorage.getItem("medstock_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;
