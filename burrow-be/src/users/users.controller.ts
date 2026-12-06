import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { REFRESH_COOKIE } from '../auth/auth.controller';
import { CurrentUser, type AuthUser } from '../auth/current-user.decorator';
import { TooLargeMessage } from '../common/too-large-message.interceptor';
import {
  AVATAR_MAX_BYTES,
  AVATAR_TOO_BIG,
  avatarError,
} from '../domain/attachments';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateMeDto } from './dto/update-me.dto';
import { UsersService } from './users.service';

@Controller('users/me')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  /** GET /users/me: the signed-in user's account and settings. */
  @Get()
  me(@CurrentUser() user: AuthUser) {
    return this.users.me(user.id);
  }

  /** PATCH /users/me: profile and settings. */
  @Patch()
  update(@CurrentUser() user: AuthUser, @Body() dto: UpdateMeDto) {
    return this.users.update(user.id, dto);
  }

  /** PATCH /users/me/password → { updated: true }. */
  @Patch('password')
  changePassword(
    @CurrentUser() user: AuthUser,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.users.changePassword(user.id, dto);
  }

  /** POST /users/me/avatar (multipart, field "file") → 201 with the updated account. JPG/PNG/WebP up to 2 MB. */
  @UseInterceptors(
    new TooLargeMessage(AVATAR_TOO_BIG),
    FileInterceptor('file', {
      limits: { fileSize: AVATAR_MAX_BYTES, files: 1 },
      fileFilter: (_req, file, accept) => {
        const problem = avatarError({
          name: file.originalname,
          type: file.mimetype,
          size: 0,
        });
        if (problem)
          accept(
            new BadRequestException({
              message: problem.message,
              field: 'file',
            }),
            false,
          );
        else accept(null, true);
      },
    }),
  )
  @Post('avatar')
  uploadAvatar(
    @CurrentUser() user: AuthUser,
    @UploadedFile() file: Express.Multer.File | undefined,
  ) {
    return this.users.setAvatar(user.id, file);
  }

  /** DELETE /users/me/avatar: back to the initial. */
  @Delete('avatar')
  removeAvatar(@CurrentUser() user: AuthUser) {
    return this.users.removeAvatar(user.id);
  }

  /** DELETE /users/me → { deleted: true }: the account, its habits and files, and the session. */
  @Delete()
  async remove(
    @CurrentUser() user: AuthUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.users.deleteAccount(user.id);
    res.clearCookie(REFRESH_COOKIE, { path: '/api/v1/auth' });
    return result;
  }
}
