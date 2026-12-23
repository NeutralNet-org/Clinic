import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogger } from '@clinic/logger';

@Injectable()
export class PrescriptionService {
  constructor(private readonly prisma: PrismaService) {}

  async getPrescriptions(tenantId: string, patientId?: string, status?: any) {
    const where: any = { tenantId };
    if (patientId) {
      where.patientId = patientId;
    }
    if (status) {
      where.status = status;
    }

    return this.prisma.tenantClient.prescription.findMany({
      where,
      include: {
        items: true,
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

  async getPrescriptionDetails(tenantId: string, id: string) {
    const rx = await this.prisma.tenantClient.prescription.findFirst({
      where: { id },
      include: {
        items: true,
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

    if (!rx) {
      throw new NotFoundException('Prescription record not found.');
    }
    return rx;
  }

  async dispatchPrescription(tenantId: string, id: string, pharmacyName: string) {
    const rx = await this.prisma.tenantClient.prescription.findFirst({
      where: { id },
    });
    if (!rx) {
      throw new NotFoundException('Prescription record not found.');
    }

    const dispatchInfo = {
      pharmacyName,
      status: 'DISPATCHED',
      dispatchedAt: new Date().toISOString(),
    };

    const updated = await this.prisma.tenantClient.prescription.update({
      where: { id },
      data: {
        pharmacyDispatch: dispatchInfo,
      },
    });

    AuditLogger.log('UPDATE', 'PRESCRIPTION', { tenantId, userId: 'PHARMACY' }, `Prescription ${id} dispatched to ${pharmacyName}`);

    return updated;
  }

  async requestRefill(tenantId: string, id: string, requestedRefills = 1) {
    const rx = await this.prisma.tenantClient.prescription.findFirst({
      where: { id },
    });
    if (!rx) {
      throw new NotFoundException('Prescription record not found.');
    }

    const currentRenewals = Array.isArray(rx.renewals) ? rx.renewals : [];
    const newRenewal = {
      requestedAt: new Date().toISOString(),
      status: 'PENDING',
      refills: requestedRefills,
    };

    const updated = await this.prisma.tenantClient.prescription.update({
      where: { id },
      data: {
        renewals: [...currentRenewals, newRenewal],
      },
    });

    AuditLogger.log('UPDATE', 'PRESCRIPTION', { tenantId, userId: rx.patientId }, `Prescription ${id} refill renewal requested.`);

    return updated;
  }

  async approveRefill(tenantId: string, id: string, renewalIndex: number) {
    const rx = await this.prisma.tenantClient.prescription.findFirst({
      where: { id },
      include: { items: true },
    });
    if (!rx) {
      throw new NotFoundException('Prescription record not found.');
    }

    const currentRenewals = Array.isArray(rx.renewals) ? [...rx.renewals] : [];
    if (renewalIndex < 0 || renewalIndex >= currentRenewals.length) {
      throw new BadRequestException('Invalid renewal request index.');
    }

    const renewal = currentRenewals[renewalIndex] as any;
    if (renewal.status !== 'PENDING') {
      throw new BadRequestException('Renewal request has already been processed.');
    }

    // Approve the renewal
    renewal.status = 'APPROVED';
    renewal.approvedAt = new Date().toISOString();

    return this.prisma.$transaction(async (tx) => {
      // 1. Update renewals list on prescription
      await tx.prescription.update({
        where: { id },
        data: {
          renewals: currentRenewals,
          status: 'ACTIVE', // Reactivate script if expired
        },
      });

      // 2. Increment refills allowed on items
      for (const item of rx.items) {
        await tx.prescriptionItem.update({
          where: { id: item.id },
          data: {
            refillsAllowed: item.refillsAllowed + (renewal.refills || 1),
          },
        });
      }

      AuditLogger.log('UPDATE', 'PRESCRIPTION', { tenantId, userId: 'DOCTOR' }, `Prescription ${id} refill request approved.`);

      return { success: true };
    });
  }

  async dispensePrescription(
    tenantId: string,
    id: string,
    verification: {
      lotNumber: string;
      expirationDate: string;
      pharmacistName: string;
    }
  ) {
    const rx = await this.prisma.tenantClient.prescription.findFirst({
      where: { id },
      include: { items: true, patient: { include: { user: true } } },
    });
    if (!rx) {
      throw new NotFoundException('Prescription record not found.');
    }

    return this.prisma.$transaction(async (tx) => {
      // 1. Decrement inventory stock counts
      for (const item of rx.items) {
        const inv = await tx.drugInventory.findFirst({
          where: { tenantId, drugName: item.drugName },
        });
        if (inv) {
          const newStock = Math.max(0, inv.stockCount - 1);
          await tx.drugInventory.update({
            where: { id: inv.id },
            data: { stockCount: newStock },
          });

          if (newStock < inv.lowStockThreshold) {
            console.log(`[LOW STOCK WARNING] Drug "${item.drugName}" is running low. Current stock: ${newStock}`);
          }
        }
      }

      // 2. Log dispensation details
      const dispDetails = {
        lotNumber: verification.lotNumber,
        expirationDate: verification.expirationDate,
        pharmacistName: verification.pharmacistName,
        dispensedAt: new Date().toISOString(),
      };

      const updated = await tx.prescription.update({
        where: { id },
        data: {
          status: 'DISPENSED',
          dispensationDetails: dispDetails,
        },
      });

      // 3. Simulated SMS patient notification
      console.log(
        `[SIMULATED NOTIFICATION] Sent SMS to ${rx.patient?.user?.phone || 'N/A'}: ` +
          `"Hi ${rx.patient?.user?.firstName || 'Patient'}, your prescription Rx-${id.slice(0, 8)} has been dispensed by ${verification.pharmacistName} and is ready for pickup!"`
      );

      AuditLogger.log('UPDATE', 'PRESCRIPTION', { tenantId, userId: 'PHARMACIST' }, `Prescription ${id} marked as DISPENSED.`);

      return updated;
    });
  }

  async getInventory(tenantId: string) {
    return this.prisma.tenantClient.drugInventory.findMany({
      where: { tenantId },
      orderBy: { drugName: 'asc' },
    });
  }

  async checkInteractions(drugsList: string[]) {
    const interactions = [
      {
        drugs: ['Amoxicillin 500mg', 'Methotrexate'],
        severity: 'HIGH',
        warning: 'Concomitant use of Amoxicillin and Methotrexate may increase methotrexate toxicity due to reduced renal excretion.',
      },
      {
        drugs: ['Lisinopril 10mg', 'Ibuprofen 400mg'],
        severity: 'MEDIUM',
        warning: 'NSAIDs (Ibuprofen) may decrease the antihypertensive effect of Lisinopril and increase risk of acute renal impairment.',
      },
      {
        drugs: ['Metformin 850mg', 'Ibuprofen 400mg'],
        severity: 'MEDIUM',
        warning: 'NSAIDs (Ibuprofen) may increase the risk of lactic acidosis when combined with Metformin by impairing renal clearance.',
      },
    ];

    const alerts: any[] = [];
    
    // Look for matches
    for (const rule of interactions) {
      const matchCount = rule.drugs.filter(d => drugsList.includes(d)).length;
      if (matchCount === rule.drugs.length) {
        alerts.push({
          drugs: rule.drugs,
          severity: rule.severity,
          warning: rule.warning,
        });
      }
    }

    return alerts;
  }
}
