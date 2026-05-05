import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { catchError, finalize } from 'rxjs/operators';
import { PrismaService } from '../prisma/prisma.service';

function asString(v: unknown): string | null {
  return typeof v === 'string' && v.trim().length ? v.trim() : null;
}

function errorInfo(err: unknown): { name: string; message: string } {
  const name =
    err && typeof err === 'object' && 'name' in err ? asString(err.name) : null;
  const message =
    err && typeof err === 'object' && 'message' in err
      ? asString(err.message)
      : null;
  return {
    name: name ?? 'Error',
    message: message ?? 'Request failed',
  };
}

function shouldAudit(method: string, path: string): boolean {
  if (!method || !path) return false;
  const m = method.toUpperCase();
  if (m === 'GET' || m === 'HEAD' || m === 'OPTIONS') return false;

  // Audit only sensitive write paths to keep noise low.
  return (
    path.startsWith('/api/admin') ||
    path.startsWith('/api/orders') ||
    path.startsWith('/api/payments') ||
    path.startsWith('/api/shipments') ||
    path.startsWith('/api/auth')
  );
}

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private readonly prisma: PrismaService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (process.env.AUDIT_ENABLED === '0') {
      return next.handle();
    }

    const http = context.switchToHttp();
    const req = http.getRequest<{
      method?: string;
      originalUrl?: string;
      ip?: string;
      headers?: Record<string, string | string[] | undefined>;
      user?: { sub?: string; email?: string; role?: string };
    }>();
    const res = http.getResponse<{ statusCode?: number }>();

    const method = req.method ?? '';
    const path = req.originalUrl ?? '';

    if (!shouldAudit(method, path)) {
      return next.handle();
    }

    const startedAt = Date.now();
    let errorName: string | null = null;
    let errorMessage: string | null = null;

    return next.handle().pipe(
      catchError((err) => {
        const info = errorInfo(err);
        errorName = info.name;
        errorMessage = info.message;
        throw err;
      }),
      finalize(() => {
        const durationMs = Date.now() - startedAt;
        const statusCode = Number(res?.statusCode ?? 0);

        const userId = req.user?.sub ?? null;
        const role = req.user?.role ?? null;
        const email = req.user?.email ?? null;

        const ua = req.headers?.['user-agent'];
        const userAgent = (Array.isArray(ua) ? ua.join(',') : ua) ?? null;

        // Fire-and-forget to avoid slowing down API responses.
        void this.prisma.auditLog
          .create({
            data: {
              userId,
              method,
              path,
              statusCode,
              durationMs,
              ip: req.ip ?? null,
              userAgent,
              meta: {
                role,
                email,
                errorName,
                errorMessage,
              },
            },
          })
          .catch(() => void 0);
      }),
    );
  }
}
