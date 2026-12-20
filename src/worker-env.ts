import type { AppEnv } from "../alchemy.run.ts";

declare global {
  namespace Cloudflare {
    // Alchemy binds the Vectorize index but does not infer its runtime type.
    interface Env extends Omit<AppEnv, "VECTORIZE"> {
      VECTORIZE: VectorizeIndex;
    }
  }

  type Env = Cloudflare.Env;
}
