import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC = 'isPublic';

/** Lets a route through the global JwtAuthGuard without an access token, e.g. login. */
export const Public = () => SetMetadata(IS_PUBLIC, true);
