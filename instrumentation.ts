// Runs once when the Next.js server starts, before it accepts requests.
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { getEnv } = await import('./lib/env');
    let env;
    try {
      env = getEnv();
    } catch (error) {
      // A failing register() leaves Next running and answering 500 to every request, which a deploy
      // would treat as healthy. Exit instead, so the deploy fails visibly and the old one keeps serving.
      console.error((error as Error).message);
      process.exit(1);
    }

    // Opt-in resolver override, applied before Payload or the pact routes open a connection
    if (env.DNS_SERVERS) {
      const { setServers } = await import('node:dns/promises');
      setServers(env.DNS_SERVERS);
    }
  }
}
