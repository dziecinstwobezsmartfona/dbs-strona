import { z } from 'zod';

// Zod probes `new Function` to decide whether it may compile fast validators. Under our CSP that probe
// is reported as a violation on every page with a form, although Zod catches it. `jitless` skips the
// probe and the compiling; the plain validators are more than fast enough for form-sized data.
// Import `z` from here (not from 'zod') in code that can run in the browser.
z.config({ jitless: true });

export { z };
