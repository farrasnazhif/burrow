import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';

/** The error body the web app reads: `field` names the input to highlight, e.g. 409 on "email". */
export interface ErrorBody {
  statusCode: number;
  message: string;
  field?: string;
}

/**
 * Turns every error into `{ statusCode, message, field? }`.
 * Throw Nest exceptions with an object to set the field: new ConflictException({ message, field: 'email' }).
 */
@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpErrorFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();

    if (!(exception instanceof HttpException)) {
      this.logger.error(exception);
      const body: ErrorBody = {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: 'Wumbo bonked his head. Try again in a moment.',
      };
      res.status(body.statusCode).json(body);
      return;
    }

    const statusCode = exception.getStatus();
    const response = exception.getResponse();
    const details = (typeof response === 'object' ? response : {}) as {
      message?: string | string[];
      field?: string;
    };
    const message = Array.isArray(details.message)
      ? details.message[0]
      : details.message;
    const body: ErrorBody = {
      statusCode,
      message: message ?? exception.message,
      field: details.field,
    };
    res.status(statusCode).json(body);
  }
}
