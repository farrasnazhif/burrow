import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { CookieOptions, Request, Response } from 'express';
import { AuthService, type Session } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { GoogleAuthGuard } from './google/google-auth.guard';
import type { GoogleProfile } from './google/google.strategy';
import { Public } from './public.decorator';

export const REFRESH_COOKIE = 'burrow_refresh';

@Public()
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  /** POST /auth/register → 201 { accessToken, user }, refresh cookie set. */
  @UseGuards(ThrottlerGuard)
  @Post('register')
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.send(res, await this.auth.register(dto));
  }

  /** POST /auth/login → 200 { accessToken, user }, refresh cookie set. */
  @UseGuards(ThrottlerGuard)
  @HttpCode(200)
  @Post('login')
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.send(res, await this.auth.login(dto));
  }

  /** POST /auth/refresh: trades the refresh cookie for a new access token and a new cookie. */
  @HttpCode(200)
  @Post('refresh')
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.send(res, await this.auth.refresh(this.readCookie(req)));
  }

  /** POST /auth/logout → 204, refresh token revoked and cookie cleared. */
  @HttpCode(204)
  @Post('logout')
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(this.readCookie(req));
    res.clearCookie(REFRESH_COOKIE, this.cookieOptions());
  }

  /** GET /auth/google: the guard redirects the browser to Google's consent screen. */
  @UseGuards(GoogleAuthGuard)
  @Get('google')
  google() {}

  /**
   * GET /auth/google/callback: Google sends the browser back here. We set the refresh cookie and
   * redirect to the web app, which trades the cookie for an access token on load.
   */
  @UseGuards(GoogleAuthGuard)
  @Get('google/callback')
  async googleCallback(
    @Req() req: Request & { user: GoogleProfile | null },
    @Res() res: Response,
  ) {
    const web = this.config.getOrThrow<string>('WEB_ORIGIN');
    const session = req.user && (await this.auth.loginWithGoogle(req.user));
    if (!session) return res.redirect(`${web}/login`);
    this.setRefreshCookie(res, session);
    res.redirect(`${web}/today`);
  }

  private send(res: Response, session: Session) {
    this.setRefreshCookie(res, session);
    return { accessToken: session.accessToken, user: session.user };
  }

  private setRefreshCookie(res: Response, session: Session) {
    res.cookie(REFRESH_COOKIE, session.refreshToken, {
      ...this.cookieOptions(),
      maxAge: session.refreshMaxAgeMs,
    });
  }

  // httpOnly: page scripts can't read it. Path: the browser only sends it to /auth routes.
  // SameSite=Lax still sends it from localhost:3000, because a different port is the same site.
  private cookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      sameSite: 'lax',
      path: '/api/v1/auth',
      secure: this.config.get('NODE_ENV') === 'production',
    };
  }

  private readCookie(req: Request): string | undefined {
    return (req.cookies as Record<string, string | undefined>)[REFRESH_COOKIE];
  }
}
