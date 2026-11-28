
import type { UserRole } from "../../database/models/user.model.js";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface AccessTokenPayload {
  sub: string;
  role: UserRole;
  type: "access";
}

export interface RefreshTokenPayload {
  sub: string;
  type: "refresh";
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: AuthenticatedUser;
  accessToken: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}
