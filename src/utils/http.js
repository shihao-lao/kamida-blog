import "server-only";
import axios from "axios";
const http = axios.create({
  baseURL: "https://api.chatanywhere.tech",
  timeout: 20000,
  headers: {
    "Content-Type": "application/json",
  },
});
http.interceptors.request.use(
  (config) => {
    const apiKey = process.env.CHATANYWHERE_API_KEY;
    if (!apiKey) throw new Error("AI 服务未配置");
    config.headers.Authorization = `Bearer ${apiKey}`;
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

export default http;
