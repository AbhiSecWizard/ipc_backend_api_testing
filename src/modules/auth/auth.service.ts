
import bcrypt from "bcryptjs";
import jwt, {
  type SignOptions
} from "jsonwebtoken";
import { randomBytes, createHash } from "node:crypto";

import { env } from "../../config/env.js";
import { User } from "../../database/models/user.model.js";
import { AppError } from "../../shared/errors/app-error.js";

import type {
  AuthenticatedUser,
  LoginInput,
  TokenPair
} from "./auth.types.js";

const ACCESS_TOKEN_EXPIRY = "15m";
const REFRESH_TOKEN_EXPIRY = "7d";

function hashToken(token: string): string {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

function createAccessToken(
  user: AuthenticatedUser
): string {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      type: "access"
    },
    env.JWT_ACCESS_SECRET,
    {
      expiresIn: ACCESS_TOKEN_EXPIRY
    }
  );
}

function createRefreshToken(
  userId: string
): string {
  return jwt.sign(
    {
      sub: userId,
      type: "refresh",
      nonce: randomBytes(16).toString("hex")
    },
    env.JWT_REFRESH_SECRET,
    {
      expiresIn: REFRESH_TOKEN_EXPIRY
    }
  );
}

function toAuthenticatedUser(
  user: {
    _id: unknown;
    name: string;
    email: string;
    role: AuthenticatedUser["role"];
  }
): AuthenticatedUser {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role
  };
}

function createTokenPair(
  user: AuthenticatedUser
): TokenPair {
  return {
    accessToken: createAccessToken(user),
    refreshToken: createRefreshToken(user.id)
  };
}

export async function login(
  input: LoginInput
): Promise<{
  user: AuthenticatedUser;
  tokens: TokenPair;
}> {
  const user = await User.findOne({
    email: input.email
  }).select("+passwordHash +refreshTokenHash");

  if (!user) {
    throw new AppError(
      "Invalid email or password",
      401,
      "INVALID_CREDENTIALS"
    );
  }

  const passwordMatches = await bcrypt.compare(
    input.password,
    user.passwordHash
  );

  if (!passwordMatches) {
    throw new AppError(
      "Invalid email or password",
      401,
      "INVALID_CREDENTIALS"
    );
  }

  if (user.status !== "active") {
    throw new AppError(
      "Your account is not active",
      403,
      "ACCOUNT_INACTIVE"
    );
  }

  const authenticatedUser = toAuthenticatedUser(user);
  const tokens = createTokenPair(authenticatedUser);

  user.refreshTokenHash = hashToken(tokens.refreshToken);
  user.lastLoginAt = new Date();

  await user.save();

  return {
    user: authenticatedUser,
    tokens
  };
}

export async function refresh(
  refreshToken: string
): Promise<{
  user: AuthenticatedUser;
  tokens: TokenPair;
}> {
  let payload: jwt.JwtPayload;

  try {
    const decoded = jwt.verify(
      refreshToken,
      env.JWT_REFRESH_SECRET
    );

    if (typeof decoded === "string") {
      throw new Error("Invalid token payload");
    }

    payload = decoded;
  } catch {
    throw new AppError(
      "Invalid or expired refresh token",
      401,
      "INVALID_REFRESH_TOKEN"
    );
  }

  if (
    payload.type !== "refresh" ||
    typeof payload.sub !== "string"
  ) {
    throw new AppError(
      "Invalid refresh token",
      401,
      "INVALID_REFRESH_TOKEN"
    );
  }

  const user = await User.findById(payload.sub)
    .select("+refreshTokenHash");

  if (
    !user ||
    user.status !== "active" ||
    !user.refreshTokenHash
  ) {
    throw new AppError(
      "Session expired. Please log in again",
      401,
      "SESSION_EXPIRED"
    );
  }

  const suppliedHash = hashToken(refreshToken);

  if (suppliedHash !== user.refreshTokenHash) {
    user.refreshTokenHash = null;
    await user.save();

    throw new AppError(
      "Refresh token reuse detected",
      401,
      "REFRESH_TOKEN_REUSED"
    );
  }

  const authenticatedUser = toAuthenticatedUser(user);
  const tokens = createTokenPair(authenticatedUser);

  user.refreshTokenHash = hashToken(tokens.refreshToken);

  await user.save();

  return {
    user: authenticatedUser,
    tokens
  };
}

export async function logout(
  userId: string
): Promise<void> {
  await User.findByIdAndUpdate(userId, {
    $set: {
      refreshTokenHash: null
    }
  });
}

export async function getCurrentUser(
  userId: string
): Promise<AuthenticatedUser> {
  const user = await User.findById(userId);

  if (!user || user.status !== "active") {
    throw new AppError(
      "User not found or inactive",
      401,
      "USER_UNAVAILABLE"
    );
  }

  return toAuthenticatedUser(user);
}
