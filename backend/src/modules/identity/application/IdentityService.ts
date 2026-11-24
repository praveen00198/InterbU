import { v4 as uuidv4 } from 'uuid';
import { IUserRepository } from '../domain/IUserRepository.js';
import { User } from '../domain/User.js';
import { hashPassword, comparePassword, signAccessToken, signRefreshToken, verifyToken } from '../../../shared/utilities/crypto.js';
import { ConflictError, UnauthorizedError, NotFoundError } from '../../../shared/errors/index.js';

export interface RegisterDTO {
  email: string;
  password: string;
  fullName: string;
  role?: 'candidate' | 'admin';
}

export interface LoginDTO {
  email: string;
  password: string;
}

export interface AuthResult {
  user: {
    id: string;
    email: string;
    fullName: string;
    role: string;
  };
  accessToken: string;
  refreshToken: string;
}

export class IdentityService {
  constructor(private userRepository: IUserRepository) {}

  async register(dto: RegisterDTO): Promise<AuthResult> {
    const normalized = dto.email.toLowerCase().trim();
    const existing = await this.userRepository.findByEmail(normalized);
    if (existing) {
      throw new ConflictError('A user with this email address already exists');
    }

    const passwordHash = await hashPassword(dto.password);
    const userId = `usr_${uuidv4().replace(/-/g, '').slice(0, 16)}`;

    const newUser = new User({
      id: userId,
      email: dto.email.trim(),
      emailNormalized: normalized,
      passwordHash,
      fullName: dto.fullName.trim(),
      role: dto.role || 'candidate',
      accountStatus: 'active',
      createdAt: new Date(),
      updatedAt: new Date(),
      version: 1,
    });

    const saved = await this.userRepository.create(newUser);

    const tokenPayload = {
      userId: saved.id,
      email: saved.email,
      role: saved.role,
    };

    return {
      user: {
        id: saved.id,
        email: saved.email,
        fullName: saved.fullName,
        role: saved.role,
      },
      accessToken: signAccessToken(tokenPayload),
      refreshToken: signRefreshToken(tokenPayload),
    };
  }

  async login(dto: LoginDTO): Promise<AuthResult> {
    const normalized = dto.email.toLowerCase().trim();
    const user = await this.userRepository.findByEmail(normalized);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isValid = await comparePassword(dto.password, user.passwordHash);
    if (!isValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    if (user.accountStatus !== 'active') {
      throw new UnauthorizedError('Account is suspended or inactive');
    }

    const tokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      },
      accessToken: signAccessToken(tokenPayload),
      refreshToken: signRefreshToken(tokenPayload),
    };
  }

  async getProfile(userId: string): Promise<User> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }
    return user;
  }

  async refresh(refreshTokenString: string): Promise<{ accessToken: string; refreshToken: string }> {
    try {
      const decoded = verifyToken(refreshTokenString);
      const user = await this.userRepository.findById(decoded.userId);
      if (!user || user.accountStatus !== 'active') {
        throw new UnauthorizedError('Invalid or expired refresh token');
      }

      const tokenPayload = {
        userId: user.id,
        email: user.email,
        role: user.role,
      };

      return {
        accessToken: signAccessToken(tokenPayload),
        refreshToken: signRefreshToken(tokenPayload),
      };
    } catch {
      throw new UnauthorizedError('Invalid or expired refresh token');
    }
  }
}
