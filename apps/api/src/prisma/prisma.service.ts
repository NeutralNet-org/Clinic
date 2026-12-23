import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@clinic/database';
import { getTenantId } from '../common/tenant-context';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  public readonly tenantClient;

  constructor() {
    super();

    const tenantScopedModels = [
      'tenantConfig',
      'user',
      'auditLog',
      'department',
      'patient',
      'appointment',
      'consultation',
      'prescription',
      'labRequest',
      'invoice',
      'payment',
      'knowledgeBase'
    ];

    this.tenantClient = this.$extends({
      query: {
        $allModels: {
          async $allOperations({ model, operation, args, query }) {
            const tenantId = getTenantId();
            const modelNameLower = model.charAt(0).toLowerCase() + model.slice(1);
            const anyArgs = args as any;
            
            if (tenantId && tenantScopedModels.includes(modelNameLower)) {
              if (['findFirst', 'findMany', 'findUnique', 'count', 'aggregate', 'groupBy'].includes(operation)) {
                anyArgs.where = { ...anyArgs.where, tenantId };
              } else if (['update', 'updateMany', 'delete', 'deleteMany'].includes(operation)) {
                anyArgs.where = { ...anyArgs.where, tenantId };
              } else if (operation === 'create') {
                anyArgs.data = { ...anyArgs.data, tenantId };
              } else if (operation === 'createMany') {
                if (Array.isArray(anyArgs.data)) {
                  anyArgs.data = anyArgs.data.map((item: any) => ({ ...item, tenantId }));
                } else {
                  anyArgs.data = { ...anyArgs.data, tenantId };
                }
              } else if (operation === 'upsert') {
                anyArgs.create = { ...anyArgs.create, tenantId };
                anyArgs.update = { ...anyArgs.update, tenantId };
              }
            }
            return query(anyArgs);
          }
        }
      }
    });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
