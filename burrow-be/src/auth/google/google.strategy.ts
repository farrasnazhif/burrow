import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Profile, Strategy } from 'passport-google-oauth20';

/** What we keep from Google's answer. */
export interface GoogleProfile {
  googleId: string;
  email: string | null; // null when Google hasn't verified it
  name: string;
}

/**
 * Passport's Google OAuth flow. On GET /auth/google it redirects to Google's consent screen;
 * on the callback it trades Google's code for the profile and hands validate() the result.
 */
@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(config: ConfigService) {
    super({
      clientID: config.getOrThrow<string>('GOOGLE_CLIENT_ID'),
      clientSecret: config.getOrThrow<string>('GOOGLE_CLIENT_SECRET'),
      callbackURL: config.getOrThrow<string>('GOOGLE_CALLBACK_URL'),
      scope: ['email', 'profile'],
    });
  }

  validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
  ): GoogleProfile {
    const email = profile.emails?.find((e) => e.verified)?.value ?? null;
    return {
      googleId: profile.id,
      email: email?.toLowerCase() ?? null,
      name: profile.displayName,
    };
  }
}
