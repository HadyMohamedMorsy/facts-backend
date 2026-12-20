import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { LanguageService } from "src/language/language.service";
import { BaseService } from "src/shared/base/base";
import { LEARNER_ROLES, Role, UserStatus } from "src/shared/enum/global-enum";
import { APIFeaturesService } from "src/shared/filters/filter.service";
import { ICrudService } from "src/shared/interfaces/crud-service.interface";
import { FindOptionsWhere, ILike, Repository } from "typeorm";
import { UpdateAccountDto } from "./dtos/account.dto";
import { UserDto } from "./dtos/create.dto";
import { PatchUserDto } from "./dtos/patch.dto";
import { User } from "./user.entity";
@Injectable()
export class UserService
  extends BaseService<User, UserDto, PatchUserDto>
  implements ICrudService<User, UserDto, PatchUserDto>
{
  constructor(
    apiFeaturesService: APIFeaturesService,
    @InjectRepository(User)
    repository: Repository<User>,
    protected readonly languageService: LanguageService,
  ) {
    super(repository, apiFeaturesService, languageService);
  }

  public async findOneByEmail(email: string) {
    const user = await this.repository.findOne({ where: { email } });
    if (!user) {
      throw new UnauthorizedException(`${email} not found`);
    }
    return user;
  }

  public async findPasswordHash(id: number): Promise<string | null> {
    const row = await this.repository
      .createQueryBuilder("u")
      .select("u.id")
      .addSelect("u.password")
      .where("u.id = :id", { id })
      .getOne();
    return row?.password ?? null;
  }

  public async searchUsers(query: string) {
    return this.repository.find({
      where: [
        { firstName: ILike(`%${query}%`) },
        { lastName: ILike(`%${query}%`) },
        { email: ILike(`%${query}%`) },
      ],
    });
  }

  public async updatePassword(id: number, hashedPassword: string) {
    const user = await this.repository.findOne({ where: { id } });
    if (!user) {
      throw new UnauthorizedException(`User with id ${id} not found`);
    }

    user.password = hashedPassword;
    return await this.repository.save(user);
  }

  public async findByEmail(email: string): Promise<User | null> {
    return await this.repository.findOne({ where: { email } });
  }

  public async updateGoogleId(id: number, googleId: string): Promise<void> {
    const user = await this.repository.findOne({ where: { id } });
    if (!user) {
      throw new UnauthorizedException(`User with id ${id} not found`);
    }

    user.googleId = googleId;
    await this.repository.save(user);
  }

  public async findByGoogleId(googleId: string): Promise<User | null> {
    return await this.repository.findOne({ where: { googleId } });
  }

  public async updateFacebookId(id: number, facebookId: string): Promise<void> {
    const user = await this.repository.findOne({ where: { id } });
    if (!user) {
      throw new UnauthorizedException(`User with id ${id} not found`);
    }

    user.facebookId = facebookId;
    await this.repository.save(user);
  }

  public async findByFacebookId(facebookId: string): Promise<User | null> {
    return await this.repository.findOne({ where: { facebookId } });
  }

  public async listCustomers() {
    return this.repository
      .createQueryBuilder("u")
      .select([
        "u.id",
        "u.firstName",
        "u.lastName",
        "u.username",
        "u.email",
        "u.phoneNumber",
        "u.avatar",
        "u.birthOfDate",
        "u.role",
        "u.type",
        "u.isActive",
        "u.createdAt",
      ])
      .where("u.type = :type", { type: UserStatus.CUSTOMER })
      .andWhere("u.role IN (:...roles)", { roles: LEARNER_ROLES })
      .orderBy("u.createdAt", "DESC")
      .getMany();
  }

  public async checkUnique(username?: string, phoneNumber?: string, exceptId?: number) {
    if (username && (await this.isTaken({ username }, exceptId))) {
      throw new ConflictException("This username is already taken");
    }
    if (phoneNumber && (await this.isTaken({ phoneNumber }, exceptId))) {
      throw new ConflictException("This phone number is already registered");
    }
  }

  private async isTaken(where: FindOptionsWhere<User>, exceptId?: number) {
    const user = await this.repository.findOne({ where, select: { id: true } });
    return !!user && user.id !== exceptId;
  }

  public async changeRole(id: number, role: Role) {
    const user = await this.findOne(id);
    if (!LEARNER_ROLES.includes(user.role)) {
      throw new BadRequestException("Only site accounts can be a student or an instructor");
    }
    await this.repository.update(id, { role });
    return { id, role };
  }

  public async getAccount(id: number) {
    const user = await this.repository.findOne({
      where: { id },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        username: true,
        email: true,
        phoneNumber: true,
        avatar: true,
        birthOfDate: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });
    if (!user) throw new NotFoundException("User not found");
    return user;
  }

  public async updateAccount(id: number, data: UpdateAccountDto) {
    const { firstName, lastName, username, phoneNumber, avatar, birthOfDate } = data;
    await this.checkUnique(username, phoneNumber, id);
    await this.repository.update(id, {
      firstName,
      lastName,
      username,
      phoneNumber,
      avatar,
      birthOfDate,
    });
    return this.getAccount(id);
  }
}
