import {
  CallHandler,
  ExecutionContext,
  NestInterceptor,
  PayloadTooLargeException,
} from '@nestjs/common';
import { catchError, throwError } from 'rxjs';

/**
 * Multer rejects an oversized upload with a plain "File too large" 413.
 * Put this before FileInterceptor to replace that text with Burrow's own message.
 */
export class TooLargeMessage implements NestInterceptor {
  constructor(private readonly message: string) {}

  intercept(_context: ExecutionContext, next: CallHandler) {
    return next
      .handle()
      .pipe(
        catchError((error: unknown) =>
          throwError(() =>
            error instanceof PayloadTooLargeException
              ? new PayloadTooLargeException(this.message)
              : error,
          ),
        ),
      );
  }
}
