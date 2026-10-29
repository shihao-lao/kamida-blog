export class ApiError extends Error {
  constructor(status, message, headers = {}) {
    super(message);
    this.status = status;
    this.headers = headers;
  }
}

export function json(data, status = 200, headers = {}) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

export function endpoint(handler) {
  return async (...args) => {
    try {
      return await handler(...args);
    } catch (error) {
      if (error instanceof ApiError) return json({ success: false, error: error.message }, error.status, error.headers);
      console.error("Interaction request failed:", error.name);
      return json({ success: false, error: "服务暂不可用，请稍后再试" }, 503);
    }
  };
}

export function requireSameOrigin(request) {
  const origin = request.headers.get("origin");
  // Next.js may normalize request.url to localhost; Host retains the browser's target.
  const target = new URL(request.url);
  if (request.headers.get("host")) target.host = request.headers.get("host");
  if (request.headers.get("sec-fetch-site") === "cross-site" || (origin && origin !== target.origin)) {
    throw new ApiError(403, "不允许跨站提交");
  }
}

export async function readJson(request) {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    throw new ApiError(415, "请使用 application/json");
  }
  const maxBytes = 8192;
  if (Number(request.headers.get("content-length")) > maxBytes) throw new ApiError(413, "请求内容过大");
  const reader = request.body?.getReader();
  if (!reader) throw new ApiError(400, "请求内容不能为空");
  let size = 0;
  const chunks = [];
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new ApiError(413, "请求内容过大");
      }
      chunks.push(Buffer.from(value));
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(400, "JSON 格式错误");
  } finally {
    reader.releaseLock();
  }
}

export function requirePost(slug, findPost) {
  if (typeof slug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new ApiError(400, "文章标识无效");
  if (!findPost(slug)) throw new ApiError(404, "文章不存在");
}
