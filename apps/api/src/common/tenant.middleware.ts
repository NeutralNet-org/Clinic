import { Injectable, NestMiddleware, NotFoundException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { tenantLocalStorage } from './tenant-context';

@Injectable()
export class TenantMiddleware implements NestMiddleware {
  constructor(private readonly prisma: PrismaService) {}

  async use(req: Request, res: Response, next: NextFunction) {
    const host = req.headers.host || '';
    const xTenantId = req.headers['x-tenant-id'] as string;

    const isExcludedPath = 
      req.path.includes('/api/auth/register') || 
      req.path.includes('/api/tenants/create') ||
      req.path === '/api' ||
      req.path === '/api/';

    if (isExcludedPath && !xTenantId) {
      return next();
    }

    let tenantId = xTenantId;

    if (!tenantId && host) {
      const subdomain = host.split('.')[0];
      if (subdomain === 'localhost' || subdomain === '127' || subdomain === 'localhost:5000') {
        const firstTenant = await this.prisma.tenant.findFirst({
          where: { isActive: true },
        });
        if (firstTenant) {
          tenantId = firstTenant.id;
        }
      } else {
        const tenant = await this.prisma.tenant.findFirst({
          where: {
            OR: [
              { subdomain },
              { customDomain: host }
            ],
            isActive: true,
          },
        });
        if (tenant) {
          tenantId = tenant.id;
        } else {
          // Fallback to default active tenant on shared hosting domains (e.g., *.onrender.com)
          const defaultTenant = await this.prisma.tenant.findFirst({
            where: { isActive: true },
            orderBy: { createdAt: 'asc' },
          });
          if (defaultTenant) {
            tenantId = defaultTenant.id;
          }
        }
      }
    }

    if (!tenantId && !isExcludedPath) {
      throw new NotFoundException('Clinic/Tenant could not be resolved or is inactive');
    }

    (req as any)['tenantId'] = tenantId;

    tenantLocalStorage.run({ tenantId }, () => {
      next();
    });
  }
}
