import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { InjectRepository } from "@nestjs/typeorm";
import * as bcrypt from "bcrypt";
import { Repository } from "typeorm";
import { CreateUserDto } from "../users/dto/user.dto";
import { User } from "../users/entities/user.entity";
import { LoginDto } from "./dto/login.dto";

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(
    dto: CreateUserDto,
  ): Promise<{ user: Omit<User, "password">; token: string }> {
    const existing = await this.userRepository.findOne({
      where: { email: dto.email },
    });

    if (existing) {
      throw new ConflictException("Email already registered");
    }

    const saltRounds =
      this.configService.get<number>("bcrypt.saltRounds") ?? 10;
    const hashedPassword = await bcrypt.hash(dto.password, saltRounds);

    const user = this.userRepository.create({
      ...dto,
      password: hashedPassword,
    });

    await this.userRepository.save(user);

    const token = this.signToken(user);
    const { password: _, ...safeUser } = user;

    return { user: safeUser as Omit<User, "password">, token };
  }

  async login(
    dto: LoginDto,
  ): Promise<{ user: Omit<User, "password">; token: string }> {
    const user = await this.userRepository.findOne({
      where: { email: dto.email, isActive: true },
      select: [
        "id",
        "name",
        "email",
        "role",
        "isActive",
        "password",
        "createdAt",
        "updatedAt",
      ],
    });
    if (!user) {
      throw new UnauthorizedException("Invalid credentials");
    }
    const isPasswordValid = await bcrypt.compare(dto.password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException("Invalid credentials");
    }

    const token = this.signToken(user);
    const { password: _, ...safeUser } = user;

    return { user: safeUser as Omit<User, "password">, token };
  }

  private signToken(user: User): string {
    return this.jwtService.sign({
      sub: user.id,
      email: user.email,
      role: user.role,
    });
  }
}
