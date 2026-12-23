import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogger } from '@clinic/logger';

@Injectable()
export class LabService {
  constructor(private readonly prisma: PrismaService) {}

  async getLabRequests(tenantId: string, patientId?: string, status?: any) {
    const where: any = { tenantId };
    if (patientId) {
      where.patientId = patientId;
    }
    if (status) {
      where.status = status;
    }

    return this.prisma.tenantClient.labRequest.findMany({
      where,
      include: {
        patient: {
          include: {
            user: { select: { firstName: true, lastName: true, email: true, phone: true } },
          },
        },
        consultation: {
          include: {
            doctor: {
              include: {
                user: { select: { firstName: true, lastName: true } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getLabRequestDetails(tenantId: string, id: string) {
    const lab = await this.prisma.tenantClient.labRequest.findFirst({
      where: { id },
      include: {
        patient: {
          include: {
            user: { select: { firstName: true, lastName: true, email: true, phone: true } },
          },
        },
        consultation: {
          include: {
            doctor: {
              include: {
                user: { select: { firstName: true, lastName: true } },
              },
            },
          },
        },
      },
    });

    if (!lab) {
      throw new NotFoundException('Laboratory record not found.');
    }
    return lab;
  }

  async updateSampleStatus(tenantId: string, id: string, sampleStatus: string) {
    const lab = await this.prisma.tenantClient.labRequest.findFirst({
      where: { id },
    });
    if (!lab) {
      throw new NotFoundException('Laboratory record not found.');
    }

    const updated = await this.prisma.tenantClient.labRequest.update({
      where: { id },
      data: { sampleStatus },
    });

    AuditLogger.log('UPDATE', 'LAB_REQUEST', { tenantId, userId: 'LAB_TECH' }, `Lab order ${id} sample status set to ${sampleStatus}`);

    return updated;
  }

  async enterLabResults(
    tenantId: string,
    id: string,
    dto: {
      resultsData: Record<string, { value: number; range: string; unit: string }>;
      resultFileUrl?: string;
    }
  ) {
    const lab = await this.prisma.tenantClient.labRequest.findFirst({
      where: { id },
    });
    if (!lab) {
      throw new NotFoundException('Laboratory record not found.');
    }

    const updated = await this.prisma.tenantClient.labRequest.update({
      where: { id },
      data: {
        resultsData: dto.resultsData || {},
        resultFileUrl: dto.resultFileUrl || null,
        status: 'COMPLETED',
        sampleStatus: 'COMPLETED',
      },
    });

    AuditLogger.log('UPDATE', 'LAB_REQUEST', { tenantId, userId: 'LAB_TECH' }, `Lab order ${id} results logged successfully.`);

    return updated;
  }

  async reviewLabRequest(tenantId: string, id: string, doctorUserId: string) {
    const lab = await this.prisma.tenantClient.labRequest.findFirst({
      where: { id },
    });
    if (!lab) {
      throw new NotFoundException('Laboratory record not found.');
    }

    const updated = await this.prisma.tenantClient.labRequest.update({
      where: { id },
      data: {
        reviewedAt: new Date(),
        reviewedBy: doctorUserId,
      },
    });

    AuditLogger.log('UPDATE', 'LAB_REQUEST', { tenantId, userId: doctorUserId }, `Lab order ${id} signed off by doctor.`);

    return updated;
  }

  async getPatientTrends(tenantId: string, patientId: string) {
    const labs = await this.prisma.tenantClient.labRequest.findMany({
      where: {
        patientId,
        status: 'COMPLETED',
      },
      orderBy: { createdAt: 'asc' },
    });

    // Re-map as dynamic progression timeline
    return labs.map((l) => ({
      id: l.id,
      testName: l.testName,
      date: l.createdAt.toISOString().split('T')[0],
      results: l.resultsData || {},
    }));
  }
}
