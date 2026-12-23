import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { Request, Response } from 'express';
import { logger } from '@clinic/logger';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const message =
      exception instanceof HttpException
        ? exception.getResponse()
        : 'Internal server error';

    const tenantId = (request as any).tenantId || 'unresolved';

    // Log the error using our structured winston logger
    const logDetails = {
      statusCode: status,
      path: request.url,
      method: request.method,
      tenantId,
      timestamp: new Date().toISOString(),
      stack: exception instanceof Error ? exception.stack : undefined,
    };

    if (status >= 500) {
      logger.error(`Exception occurred: ${exception.message || exception}`, logDetails);
    } else {
      logger.warn(`Client exception: ${JSON.stringify(message)}`, logDetails);
    }

    // Standardized API error response
    response.status(status).json({
      statusCode: status,
      timestamp: logDetails.timestamp,
      path: request.url,
      message: typeof message === 'object' && (message as any).message ? (message as any).message : message,
    });
  }
}
