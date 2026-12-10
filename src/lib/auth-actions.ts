type PasswordAuthClient<Result> = {
  auth: {
    signInWithPassword: (credentials: { email: string; password: string }) => Promise<Result>;
  };
};

export function signInWithPassword<Result>(
  client: PasswordAuthClient<Result>,
  email: string,
  password: string,
): Promise<Result> {
  return client.auth.signInWithPassword({ email: email.trim(), password });
}
