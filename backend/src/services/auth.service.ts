import type { registerUserInput, loginUserInput } from '../schemas/user.schema.ts';
import { ConflictError, AuthenticationError, ForbiddenError, NotFoundError } from '../expectation/index.ts';
import type { UserRegisterResponse, UserLoginResponse, TokenPairResponse, UserProfileResponse } from '../types/auth.type.ts';
import { createSession, rotateRefreshToken, revokeRefreshToken } from './refresh-token.service.ts';
import { userRepository } from '../repositories/user.repository.ts';
import { prisma } from '../config/prisma.ts';
import { isUniqueViolation } from '../utils/prisma-error.ts';
import bcrypt from 'bcryptjs';

export async function registerUser(input: registerUserInput): Promise<UserRegisterResponse> {
  const normalizedName = input.name.trim();
  const normalizedEmail = input.email.trim().toLowerCase();

  const existingUser = await userRepository.findByEmail(normalizedEmail);
  if (existingUser) {
    throw new ConflictError('Email sudah digunakan');
  }

  const hashedPassword = await bcrypt.hash(input.password, 10);

  try {
    const user = await userRepository.createKeeper({
      name: normalizedName,
      email: normalizedEmail,
      password: hashedPassword,
    });

    return {
      nama: user.name,
      email: user.email,
      peran: user.role,
    };
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ConflictError('Email sudah digunakan');
    }

    throw error;
  }
}

export async function loginUser(input: loginUserInput): Promise<UserLoginResponse> {
  const { email, password } = input;

  const user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    throw new AuthenticationError('Email tidak ditemukan');
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    throw new AuthenticationError('Kata sandi salah');
  }

  if (!user.isActive) {
    throw new ForbiddenError('Akun Anda telah dinonaktifkan oleh Pemilik Warung.');
  }

  const session = await createSession({ id: user.id, role: user.role });

  return {
    token_akses: session.tokenAkses,
    token_penyegaran: session.tokenPenyegaran,
  };
}

export async function refreshSession(tokenPenyegaran: string): Promise<TokenPairResponse> {
  return rotateRefreshToken(tokenPenyegaran);
}

export async function logoutSession(tokenPenyegaran: string): Promise<void> {
  await revokeRefreshToken(tokenPenyegaran);
}

export async function getCurrentUser(userId: number): Promise<UserProfileResponse> {
  const user = await userRepository.findById(userId);

  if (!user) {
    throw new NotFoundError('Pengguna tidak ditemukan');
  }

  return {
    id: user.id,
    nama: user.name,
    nama_pengguna: user.name,
    email: user.email,
    peran: user.role,
    aktif: user.isActive,
  };
}

