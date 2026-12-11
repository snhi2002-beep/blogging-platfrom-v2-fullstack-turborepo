import { prisma } from "../../infrastructure/database/databaseConnection.js";
import type { User, RfTokens, ResetToken } from "../../../generated/prisma/client.js";
import type { AuthRepository, UserCreateInput } from "./auth.repository.js";
import type { Metadata } from "./auth.types.js";

export class PrismaAuthRepository implements AuthRepository {
  async findByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { email } });
  }

  async findById(id: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { id } });
  }

  async isUsernameAvailable(username: string): Promise<boolean> {
    const count = await prisma.user.count({ where: { username } });
    return count === 0;
  }

  async create(data: UserCreateInput): Promise<User> {
    return prisma.user.create({ data });
  }

  async insertRfToken(
    userId: string,
    tokenId: string,
    tokenHash: string,
    metadata: Metadata,
  ): Promise<RfTokens> {
    return prisma.rfTokens.create({
      data: {
        id: tokenId,
        tokenHash,
        userId,
        userIp: metadata.userIp,
        userAgent: metadata.userAgent,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });
  }

  async findTokenById(id: string): Promise<RfTokens | null> {
    return prisma.rfTokens.findUnique({ where: { id } });
  }

  async updateTokenById(id: string, tokenHash: string): Promise<RfTokens | null> {
    return prisma.rfTokens.update({
      where: { id },
      data: { tokenHash },
    });
  }

  async createWithAuthData(
    data: UserCreateInput,
    eventType: string,
    tokenId: string,
    tokenHash: string,
    metadata: Metadata,
  ): Promise<{ user: User; refreshToken: RfTokens }> {
    return prisma.$transaction(async (tx) => {
      const user = await tx.user.create({ data });
      const refreshToken = await tx.rfTokens.create({
        data: {
          id: tokenId,
          tokenHash,
          userId: user.id,
          userIp: metadata.userIp,
          userAgent: metadata.userAgent,
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
      });
      await tx.authOutbox.create({
        data: {
          eventType,
          username: user.username,
          userEmail: user.email,
          userIp: metadata.userIp,
          userAgent: metadata.userAgent,
        },
      });
      return { user, refreshToken };
    });
  }

  async insertRestToken(userId: string, tokenHash: string): Promise<ResetToken> {
    return prisma.$transaction(async (tx) => {
      const now = new Date();
      await tx.resetToken.updateMany({
        where: { userId, usedAt: null },
        data: { usedAt: now },
      });

      return tx.resetToken.create({
        data: {
          tokenHash,
          userId,
          expiresAt: new Date(now.getTime() + 30 * 60 * 1000),
        },
      });
    });
  }

  async resetPassword(tokenHash: string, passwordHash: string): Promise<boolean> {
    return prisma.$transaction(async (tx) => {
      const now = new Date();
      const resetToken = await tx.resetToken.findFirst({
        where: {
          tokenHash,
          usedAt: null,
          expiresAt: { gt: now },
        },
      });

      if (!resetToken) return false;

      // Claim the token conditionally so concurrent requests cannot reuse it.
      const claimed = await tx.resetToken.updateMany({
        where: {
          tokenId: resetToken.tokenId,
          usedAt: null,
          expiresAt: { gt: now },
        },
        data: { usedAt: now },
      });

      if (claimed.count !== 1) return false;

      await tx.user.update({
        where: { id: resetToken.userId },
        data: { passwordHash },
      });

      // Revoke all existing sessions after a successful password reset.
      await tx.rfTokens.updateMany({
        where: { userId: resetToken.userId, revokedAt: null },
        data: { revokedAt: now },
      });

      // Invalidate any other outstanding reset links for this account.
      await tx.resetToken.updateMany({
        where: {
          userId: resetToken.userId,
          usedAt: null,
        },
        data: { usedAt: now },
      });

      return true;
    });
  }
}