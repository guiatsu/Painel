import {
  authorizeTelegramBotRequest,
  getGatewayTokenStatus,
} from "../../../../lib/telegram-bot-authorization.ts";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 2048;

function jsonResponse(status: number, authorized: boolean): Response {
  return Response.json(
    { authorized },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

async function readBodyLimited(request: Request): Promise<Uint8Array | null> {
  const reader = request.body?.getReader();
  if (!reader) return new Uint8Array();

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_BODY_BYTES) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const body = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

export async function POST(request: Request): Promise<Response> {
  const tokenStatus = getGatewayTokenStatus(
    process.env.PAINEL_BOT_API_TOKEN,
    request.headers.get("authorization"),
  );
  if (tokenStatus === "unconfigured") return jsonResponse(503, false);
  if (tokenStatus === "unauthorized") return jsonResponse(401, false);

  const contentType = request.headers.get("content-type") ?? "";
  const mediaType = contentType.split(";", 1)[0].trim().toLowerCase();
  if (mediaType !== "application/json") {
    return jsonResponse(400, false);
  }

  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader !== null &&
      (!/^\d+$/.test(contentLengthHeader) || Number(contentLengthHeader) > MAX_BODY_BYTES)) {
    return jsonResponse(400, false);
  }

  let input: unknown;
  try {
    const body = await readBodyLimited(request);
    if (body === null) return jsonResponse(400, false);
    input = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body));
  } catch {
    return jsonResponse(400, false);
  }

  const result = authorizeTelegramBotRequest(
    input,
    process.env.PAINEL_BOT_USER_PERMISSIONS_JSON,
  );
  return jsonResponse(result.status, result.authorized);
}
