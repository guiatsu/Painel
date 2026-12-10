import { timingSafeEqual } from "node:crypto";

export const TELEGRAM_BOT_ACTIONS = ["message", "add", "report", "delete"] as const;

export type TelegramBotAction = (typeof TELEGRAM_BOT_ACTIONS)[number];

type AuthorizationResult = {
  status: 200 | 400 | 403 | 503;
  authorized: boolean;
};

const actionSet = new Set<string>(TELEGRAM_BOT_ACTIONS);
const telegramIdPattern = /^[1-9]\d{0,19}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function getGatewayTokenStatus(
  expectedToken: string | undefined,
  authorizationHeader: string | null,
): "authorized" | "unauthorized" | "unconfigured" {
  if (!expectedToken || expectedToken.length < 43) return "unconfigured";

  const match = /^Bearer ([A-Za-z0-9_-]+)$/.exec(authorizationHeader ?? "");
  if (!match) return "unauthorized";

  const expected = Buffer.from(expectedToken, "utf8");
  const provided = Buffer.from(match[1], "utf8");
  if (expected.length !== provided.length) return "unauthorized";

  return timingSafeEqual(expected, provided) ? "authorized" : "unauthorized";
}

function parsePermissions(
  permissionsJson: string | undefined,
): Map<string, Set<TelegramBotAction>> | null {
  if (permissionsJson === undefined || permissionsJson.trim() === "") return new Map();

  try {
    const parsed: unknown = JSON.parse(permissionsJson);
    if (!isRecord(parsed)) return null;

    const permissions = new Map<string, Set<TelegramBotAction>>();
    for (const [telegramUserId, actions] of Object.entries(parsed)) {
      if (!telegramIdPattern.test(telegramUserId) || !Array.isArray(actions)) return null;
      if (!actions.every((action): action is TelegramBotAction =>
        typeof action === "string" && actionSet.has(action),
      )) return null;
      permissions.set(telegramUserId, new Set(actions));
    }
    return permissions;
  } catch {
    return null;
  }
}

export function authorizeTelegramBotRequest(
  input: unknown,
  permissionsJson: string | undefined,
): AuthorizationResult {
  if (!isRecord(input)) return { status: 400, authorized: false };

  const expectedKeys = ["action", "chatType", "platform", "telegramUserId"];
  const actualKeys = Object.keys(input).sort();
  if (actualKeys.length !== expectedKeys.length ||
      !actualKeys.every((key, index) => key === expectedKeys[index])) {
    return { status: 400, authorized: false };
  }

  const { platform, chatType, telegramUserId, action } = input;
  if (platform !== "telegram" || chatType !== "dm") {
    return { status: 403, authorized: false };
  }
  if (typeof telegramUserId !== "string" || !telegramIdPattern.test(telegramUserId)) {
    return { status: 400, authorized: false };
  }
  if (typeof action !== "string" || !actionSet.has(action)) {
    return { status: 400, authorized: false };
  }

  const permissions = parsePermissions(permissionsJson);
  if (!permissions) return { status: 503, authorized: false };

  const authorized = permissions.get(telegramUserId)?.has(action as TelegramBotAction) ?? false;
  return authorized
    ? { status: 200, authorized: true }
    : { status: 403, authorized: false };
}
