import { Injectable, NestMiddleware } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { NextFunction, Request, Response } from "express";
import { UserService } from "src/users/user.service";

@Injectable()
export class UserMiddleware implements NestMiddleware {
  readonly #jwt = new JwtService();

  constructor(private readonly userService: UserService) {}

  async use(req: Request, res: Response, next: NextFunction) {
    req["createdBy"] = await this.#userFromToken(req).catch(() => undefined);
    next();
  }

  async #userFromToken(req: Request) {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return undefined;

    const { sub } = await this.#jwt.verifyAsync(token, { secret: process.env.JWT_SECRET });
    return this.userService.findOne(+sub);
  }
}
