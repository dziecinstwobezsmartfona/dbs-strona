// Runs once when the Next.js server starts, before it accepts requests.
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { getEnv } = await import('./lib/env');
    try {
      getEnv();
    } catch (error) {
      // A failing register() leaves Next running and answering 500 to every request, which a deploy
      // would treat as healthy. Exit instead, so the deploy fails visibly and the old one keeps serving.
      console.error((error as Error).message);
      process.exit(1);
    }
  }
}
