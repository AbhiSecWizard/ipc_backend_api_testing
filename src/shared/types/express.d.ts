import type {
  AuthenticatedUser
} from "../../modules/auth/auth.types.js";

declare module "http" {
  interface IncomingMessage {
    rawBody?: Buffer;
  }
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      rawBody?: Buffer;
      validatedQuery?: unknown;
    }
  }
}

export {};