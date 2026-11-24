import { IUserRepository } from '../domain/IUserRepository.js';
import { User } from '../domain/User.js';
import { UserModel, IUserDocument } from './MongooseUser.js';
import { isDatabaseConnected } from '../../../infrastructure/database/connection.js';
import { PersistentFileStore } from '../../../infrastructure/database/fileStore.js';

export class UserRepository implements IUserRepository {
  private memoryUsers = new Map<string, User>();

  constructor() {
    const loaded = PersistentFileStore.loadCollection<any>('users');
    for (const [id, item] of loaded) {
      this.memoryUsers.set(
        id,
        new User({
          id: item.id,
          email: item.email,
          emailNormalized: item.emailNormalized,
          passwordHash: item.passwordHash,
          fullName: item.fullName,
          role: item.role,
          accountStatus: item.accountStatus,
          createdAt: new Date(item.createdAt),
          updatedAt: new Date(item.updatedAt),
          version: item.version,
        })
      );
    }
  }

  private mapDocumentToDomain(doc: IUserDocument): User {
    return new User({
      id: doc._id,
      email: doc.email,
      emailNormalized: doc.emailNormalized,
      passwordHash: doc.passwordHash,
      fullName: doc.fullName,
      role: doc.role,
      accountStatus: doc.accountStatus,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
      version: doc.version,
    });
  }

  async findById(id: string): Promise<User | null> {
    if (isDatabaseConnected()) {
      const doc = await UserModel.findById(id).exec();
      return doc ? this.mapDocumentToDomain(doc) : null;
    }
    return this.memoryUsers.get(id) || null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const normalized = email.toLowerCase().trim();
    if (isDatabaseConnected()) {
      const doc = await UserModel.findOne({ emailNormalized: normalized }).exec();
      return doc ? this.mapDocumentToDomain(doc) : null;
    }
    for (const user of this.memoryUsers.values()) {
      if (user.emailNormalized === normalized) {
        return user;
      }
    }
    return null;
  }

  async create(user: User): Promise<User> {
    if (isDatabaseConnected()) {
      const created = await UserModel.create({
        _id: user.id,
        email: user.email,
        emailNormalized: user.emailNormalized,
        passwordHash: user.passwordHash,
        fullName: user.fullName,
        role: user.role,
        accountStatus: user.accountStatus,
        version: user.version,
      });
      return this.mapDocumentToDomain(created);
    }
    this.memoryUsers.set(user.id, user);
    PersistentFileStore.saveCollection('users', this.memoryUsers);
    return user;
  }

  async update(user: User): Promise<User> {
    user.updatedAt = new Date();
    user.version += 1;
    if (isDatabaseConnected()) {
      const updated = await UserModel.findByIdAndUpdate(
        user.id,
        {
          fullName: user.fullName,
          role: user.role,
          accountStatus: user.accountStatus,
          updatedAt: user.updatedAt,
          version: user.version,
        },
        { new: true }
      ).exec();
      if (!updated) throw new Error('User not found for update');
      return this.mapDocumentToDomain(updated);
    }
    this.memoryUsers.set(user.id, user);
    PersistentFileStore.saveCollection('users', this.memoryUsers);
    return user;
  }

  async delete(id: string): Promise<boolean> {
    if (isDatabaseConnected()) {
      const result = await UserModel.findByIdAndDelete(id).exec();
      return !!result;
    }
    return this.memoryUsers.delete(id);
  }
}
