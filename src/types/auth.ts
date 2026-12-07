export type UserRole = "User" | "Admin";

export interface AccessTokenPayload {
  userId: string;
  role: UserRole;
  tokenVersion: number;
}

export interface RefreshTokenPayload {
  userId: string;
  tokenId: string;
}
