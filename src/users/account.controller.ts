import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Put,
  UnauthorizedException,
} from "@nestjs/common";
import { HashingProvider } from "src/auth/providers/hashing.provider";
import { ActiveUser } from "src/shared/decorators/active-user.decorator";
import { ChangeOwnPasswordDto, UpdateAccountDto } from "./dtos/account.dto";
import { UserService } from "./user.service";

@Controller("account")
export class AccountController {
  constructor(
    private readonly users: UserService,
    private readonly hashing: HashingProvider,
  ) {}

  @Get("me")
  public async me(@ActiveUser("sub") userId: number) {
    const user = await this.users.getAccount(+userId);
    if (user.isActive === false) throw new ForbiddenException("This account has been disabled");
    return { data: user };
  }

  @Put("me")
  public async update(@ActiveUser("sub") userId: number, @Body() body: UpdateAccountDto) {
    return { data: await this.users.updateAccount(+userId, body) };
  }

  @Put("password")
  public async changePassword(
    @ActiveUser("sub") userId: number,
    @Body() body: ChangeOwnPasswordDto,
  ) {
    const hash = await this.users.findPasswordHash(+userId);
    const ok = !!hash && (await this.hashing.comparePassword(body.currentPassword, hash));
    if (!ok) throw new UnauthorizedException("Current password is not correct");

    await this.users.updatePassword(+userId, await this.hashing.hashPassword(body.password));
    return { data: true };
  }
}
