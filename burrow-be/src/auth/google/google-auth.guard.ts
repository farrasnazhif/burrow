import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { GoogleProfile } from './google.strategy';

/**
 * Runs the Google strategy. If the user cancels on Google's screen or the code is bad,
 * req.user is null instead of a 401, so the callback can send them back to the login page.
 */
@Injectable()
export class GoogleAuthGuard extends AuthGuard('google') {
  handleRequest<TUser = GoogleProfile | null>(
    _err: unknown,
    user: GoogleProfile | false,
  ): TUser {
    return (user || null) as TUser;
  }
}
