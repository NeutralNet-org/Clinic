import { Injectable, ConflictException, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService
  ) {}

  async register(dto: {
    clinicName: string;
    subdomain: string;
    email: string;
    passwordRaw: string;
    firstName: string;
    lastName: string;
  }) {
    const existingTenant = await this.prisma.tenant.findUnique({
      where: { subdomain: dto.subdomain.toLowerCase() },
    });
    if (existingTenant) {
      throw new ConflictException('Subdomain is already registered');
    }

    return this.prisma.$transaction(async (tx) => {
      const newTenant = await tx.tenant.create({
        data: {
          name: dto.clinicName,
          subdomain: dto.subdomain.toLowerCase(),
          config: {
            create: {}
          }
        }
      });

      const permissionsToSeed = [
        { action: 'CREATE', resource: 'PATIENT' },
        { action: 'READ', resource: 'PATIENT' },
        { action: 'UPDATE', resource: 'PATIENT' },
        { action: 'DELETE', resource: 'PATIENT' },
        { action: 'CREATE', resource: 'APPOINTMENT' },
        { action: 'READ', resource: 'APPOINTMENT' },
        { action: 'UPDATE', resource: 'APPOINTMENT' },
        { action: 'DELETE', resource: 'APPOINTMENT' },
        { action: 'CREATE', resource: 'CONSULTATION' },
        { action: 'READ', resource: 'CONSULTATION' },
        { action: 'UPDATE', resource: 'CONSULTATION' },
        { action: 'CREATE', resource: 'PRESCRIPTION' },
        { action: 'READ', resource: 'PRESCRIPTION' },
        { action: 'UPDATE', resource: 'PRESCRIPTION' },
        { action: 'CREATE', resource: 'LAB_REQUEST' },
        { action: 'READ', resource: 'LAB_REQUEST' },
        { action: 'UPDATE', resource: 'LAB_REQUEST' },
        { action: 'CREATE', resource: 'INVOICE' },
        { action: 'READ', resource: 'INVOICE' },
        { action: 'UPDATE', resource: 'INVOICE' },
        { action: 'CREATE', resource: 'PAYMENT' },
        { action: 'READ', resource: 'PAYMENT' },
        { action: 'MANAGE', resource: 'TENANT' },
        { action: 'MANAGE', resource: 'STAFF' },
      ];

      const dbPermissions = [];
      for (const p of permissionsToSeed) {
        let dbPermission = await tx.permission.findFirst({
          where: { action: p.action, resource: p.resource }
        });
        if (!dbPermission) {
          dbPermission = await tx.permission.create({
            data: { action: p.action, resource: p.resource, description: `${p.action} permission on ${p.resource}` }
          });
        }
        dbPermissions.push(dbPermission);
      }

      const roleNames = ['ADMIN', 'DOCTOR', 'RECEPTIONIST', 'PATIENT'];
      const dbRoles: Record<string, any> = {};
      for (const rName of roleNames) {
        let dbRole = await tx.role.findFirst({
          where: { name: rName }
        });
        if (!dbRole) {
          dbRole = await tx.role.create({
            data: { name: rName, description: `${rName} Role` }
          });
        }
        dbRoles[rName] = dbRole;
      }

      for (const perm of dbPermissions) {
        const existingMap = await tx.rolePermission.findUnique({
          where: {
            roleId_permissionId: { roleId: dbRoles['ADMIN'].id, permissionId: perm.id }
          }
        });
        if (!existingMap) {
          await tx.rolePermission.create({
            data: { roleId: dbRoles['ADMIN'].id, permissionId: perm.id }
          });
        }
      }

      const hashedPassword = await bcrypt.hash(dto.passwordRaw, 10);
      
      const adminUser = await tx.user.create({
        data: {
          tenantId: newTenant.id,
          email: dto.email.toLowerCase(),
          passwordHash: hashedPassword,
          firstName: dto.firstName,
          lastName: dto.lastName,
          roleId: dbRoles['ADMIN'].id,
        }
      });

      return { tenantId: newTenant.id, adminId: adminUser.id };
    });
  }

  async login(dto: { email: string; passwordRaw: string; tenantId: string }) {
    const user = await this.prisma.user.findFirst({
      where: {
        tenantId: dto.tenantId,
        email: dto.email.toLowerCase(),
        isActive: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid login credentials');
    }

    const passwordMatch = await bcrypt.compare(dto.passwordRaw, user.passwordHash);
    if (!passwordMatch) {
      throw new UnauthorizedException('Invalid login credentials');
    }

    const payload = { sub: user.id, email: user.email, tenantId: user.tenantId };
    const token = this.jwtService.sign(payload);

    return {
      accessToken: token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        tenantId: user.tenantId,
      }
    };
  }
}
