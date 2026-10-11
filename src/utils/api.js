import "server-only";
import http from "./http.js";
import { getSummaryMessages, parseSummary } from "../lib/summary.js";

export async function chatWithChatAnywhere(prompt) {
  const response = await http.post("/v1/chat/completions", {
    model: process.env.CHATANYWHERE_MODEL || "gpt-3.5-turbo",
    messages: [
      { role: "system", content: "你是专业的前端开发者，请用中文简要解释前端概念。" },
      { role: "user", content: String(prompt).slice(0, 10000) },
    ],
  });
  return response.data.choices[0].message.content;
}

export async function articleSummary(content, { title, model = process.env.CHATANYWHERE_MODEL || "gpt-3.5-turbo" } = {}) {
  const response = await http.post("/v1/chat/completions", {
    model, temperature: 0.2, messages: getSummaryMessages(String(content ?? ""), title),
  });
  return parseSummary(response.data.choices[0].message.content);
}

const api = { chatWithChatAnywhere, articleSummary };
export default api;
