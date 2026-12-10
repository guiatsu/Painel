import assert from "node:assert/strict";
import test from "node:test";

import { POST } from "../app/api/bot/authorize/route.ts";

const TEST_TOKEN = "t".repeat(64);
const TEST_USER_ID = "999999999999";
const PERMISSIONS = JSON.stringify({ [TEST_USER_ID]: ["message", "report"] });

type TestEnvironment = {
  apiToken?: string;
  permissions?: string;
  authorization?: string;
  contentType?: string;
  rawBody?: string;
};

async function postAuthorization(
  body: unknown,
  environment: TestEnvironment = {},
): Promise<Response> {
  const previous = {
    apiToken: process.env.PAINEL_BOT_API_TOKEN,
    permissions: process.env.PAINEL_BOT_USER_PERMISSIONS_JSON,
  };
  const hasOwn = (key: keyof TestEnvironment) => Object.hasOwn(environment, key);

  if (hasOwn("apiToken")) {
    if (environment.apiToken === undefined) delete process.env.PAINEL_BOT_API_TOKEN;
    else process.env.PAINEL_BOT_API_TOKEN = environment.apiToken;
  } else {
    process.env.PAINEL_BOT_API_TOKEN = TEST_TOKEN;
  }

  if (hasOwn("permissions")) {
    if (environment.permissions === undefined) delete process.env.PAINEL_BOT_USER_PERMISSIONS_JSON;
    else process.env.PAINEL_BOT_USER_PERMISSIONS_JSON = environment.permissions;
  } else {
    process.env.PAINEL_BOT_USER_PERMISSIONS_JSON = PERMISSIONS;
  }

  const authorization = environment.authorization ?? `Bearer ${TEST_TOKEN}`;
  const request = new Request("http://localhost/api/bot/authorize", {
    method: "POST",
    headers: {
      authorization,
      "content-type": environment.contentType ?? "application/json",
    },
    body: environment.rawBody ?? JSON.stringify(body),
  });

  try {
    return await POST(request);
  } finally {
    if (previous.apiToken === undefined) delete process.env.PAINEL_BOT_API_TOKEN;
    else process.env.PAINEL_BOT_API_TOKEN = previous.apiToken;
    if (previous.permissions === undefined) delete process.env.PAINEL_BOT_USER_PERMISSIONS_JSON;
    else process.env.PAINEL_BOT_USER_PERMISSIONS_JSON = previous.permissions;
  }
}

function requestBody(overrides: Record<string, unknown> = {}) {
  return {
    platform: "telegram",
    chatType: "dm",
    telegramUserId: TEST_USER_ID,
    action: "message",
    ...overrides,
  };
}

test("authorization is unavailable when the server token is not configured", async () => {
  const response = await postAuthorization(requestBody(), { apiToken: undefined });

  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { authorized: false });
});

test("an invalid gateway bearer token is rejected", async () => {
  const response = await postAuthorization(requestBody(), { authorization: "Bearer wrong" });

  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { authorized: false });
});

test("short gateway secrets are treated as unconfigured", async () => {
  const shortToken = "t".repeat(32);
  const response = await postAuthorization(requestBody(), {
    apiToken: shortToken,
    authorization: `Bearer ${shortToken}`,
  });

  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { authorized: false });
});

test("missing permissions deny every sender by default", async () => {
  const response = await postAuthorization(requestBody(), { permissions: undefined });

  assert.equal(response.status, 403);
  assert.deepEqual(await response.json(), { authorized: false });
});

test("only Telegram DMs are eligible for authorization", async () => {
  const groupResponse = await postAuthorization(requestBody({ chatType: "group" }));
  const otherPlatformResponse = await postAuthorization(requestBody({ platform: "discord" }));

  assert.equal(groupResponse.status, 403);
  assert.equal(otherPlatformResponse.status, 403);
});

test("permissions are scoped to both the exact sender and action", async () => {
  const unknownSender = await postAuthorization(requestBody({ telegramUserId: "888888888888" }));
  const ungrantedAction = await postAuthorization(requestBody({ action: "delete" }));

  assert.equal(unknownSender.status, 403);
  assert.equal(ungrantedAction.status, 403);
});

test("an explicitly granted sender and action are authorized", async () => {
  const response = await postAuthorization(requestBody({ action: "report" }));

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { authorized: true });
});

test("malformed permission configuration fails closed", async () => {
  const response = await postAuthorization(requestBody(), { permissions: "not-json" });

  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { authorized: false });
});

test("non-JSON media types are rejected exactly", async () => {
  const response = await postAuthorization(requestBody({ action: "report" }), {
    contentType: "application/jsonp",
  });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { authorized: false });
});

test("oversized bodies are rejected even without a Content-Length header", async () => {
  const body = `${JSON.stringify(requestBody())}${" ".repeat(2049)}`;
  const response = await postAuthorization(requestBody(), { rawBody: body });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { authorized: false });
});

test("invalid request data is rejected", async () => {
  const response = await postAuthorization(requestBody({ action: "run-sql" }));

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { authorized: false });
});
