import { PrismaClient } from '@clinic/database';

let prisma: PrismaClient | null = null;
if (process.env.DATABASE_URL) {
  prisma = new PrismaClient();
}

export interface TenantBranding {
  id: string;
  name: string;
  primaryColor: string;
  secondaryColor: string;
  logoUrl?: string | null;
  faviconUrl?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  hours?: any;
}

export async function resolveTenantBranding(host: string | null): Promise<TenantBranding> {
  const defaults = {
    id: 'default',
    name: 'Have Your Business Online™ Clinic',
    primaryColor: '#1e3a8a',
    secondaryColor: '#10b981',
  };

  if (!host || !prisma) {
    return defaults;
  }

  const subdomain = host.split('.')[0];
  try {
    const tenant = await prisma.tenant.findFirst({
      where: {
        OR: [
          { subdomain: subdomain },
          { customDomain: host }
        ]
      },
      include: {
        config: true
      }
    });

    if (tenant) {
      return {
        id: tenant.id,
        name: tenant.name,
        primaryColor: tenant.config?.primaryColor || defaults.primaryColor,
        secondaryColor: tenant.config?.secondaryColor || defaults.secondaryColor,
        logoUrl: tenant.config?.logoUrl,
        faviconUrl: tenant.config?.faviconUrl,
        phone: tenant.config?.clinicPhone,
        email: tenant.config?.clinicEmail,
        address: tenant.config?.clinicAddress,
        hours: tenant.config?.businessHours,
      };
    }
  } catch (err) {
    console.error('Error resolving tenant branding from DB', err);
  }

  return defaults;
}
