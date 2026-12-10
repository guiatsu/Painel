import assert from "node:assert/strict";
import test from "node:test";

import { signInWithPassword } from "./auth-actions.ts";

test("password sign-in trims the email but preserves the password", async () => {
  let received: { email: string; password: string } | undefined;
  const response = { data: "session", error: null };
  const client = {
    auth: {
      signInWithPassword: async (credentials: { email: string; password: string }) => {
        received = credentials;
        return response;
      },
    },
  };

  const result = await signInWithPassword(client, "  dad@example.com  ", "  exact password  ");

  assert.deepEqual(received, { email: "dad@example.com", password: "  exact password  " });
  assert.equal(result, response);
});
