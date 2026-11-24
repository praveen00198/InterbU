export interface UserProps {
  id: string;
  email: string;
  emailNormalized: string;
  passwordHash: string;
  fullName: string;
  role: 'candidate' | 'admin';
  accountStatus: 'active' | 'suspended' | 'pending';
  createdAt: Date;
  updatedAt: Date;
  version: number;
}

export class User {
  public readonly id: string;
  public readonly email: string;
  public readonly emailNormalized: string;
  public readonly passwordHash: string;
  public fullName: string;
  public role: 'candidate' | 'admin';
  public accountStatus: 'active' | 'suspended' | 'pending';
  public readonly createdAt: Date;
  public updatedAt: Date;
  public version: number;

  constructor(props: UserProps) {
    this.id = props.id;
    this.email = props.email;
    this.emailNormalized = props.emailNormalized;
    this.passwordHash = props.passwordHash;
    this.fullName = props.fullName;
    this.role = props.role;
    this.accountStatus = props.accountStatus;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
    this.version = props.version;
  }

  public toJSON() {
    return {
      id: this.id,
      email: this.email,
      fullName: this.fullName,
      role: this.role,
      accountStatus: this.accountStatus,
      createdAt: this.createdAt,
    };
  }
}
