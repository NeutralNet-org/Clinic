import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogger } from '@clinic/logger';
import { Prisma } from '@prisma/client';

@Injectable()
export class BillingService {
  constructor(private readonly prisma: PrismaService) {}

  async getInvoices(tenantId: string, patientId?: string, status?: any) {
    const where: any = { tenantId };
    if (patientId) {
      where.patientId = patientId;
    }
    if (status) {
      where.status = status;
    }

    return this.prisma.tenantClient.invoice.findMany({
      where,
      include: {
        items: true,
        payments: true,
        patient: {
          include: {
            user: { select: { firstName: true, lastName: true, email: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getInvoiceDetails(tenantId: string, id: string) {
    const invoice = await this.prisma.tenantClient.invoice.findFirst({
      where: { id },
      include: {
        items: true,
        payments: true,
        patient: {
          include: {
            user: { select: { firstName: true, lastName: true, email: true } },
          },
        },
      },
    });

    if (!invoice) {
      throw new NotFoundException('Invoice record not found.');
    }
    return invoice;
  }

  async createInvoice(
    tenantId: string,
    dto: {
      patientId: string;
      dueDate: string;
      taxAmount?: number;
      discountAmount?: number;
      items: Array<{
        description: string;
        unitPrice: number;
        quantity?: number;
      }>;
    }
  ) {
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('An invoice must contain at least one item.');
    }

    return this.prisma.$transaction(async (tx) => {
      const tax = dto.taxAmount || 0;
      const discount = dto.discountAmount || 0;

      // Calculate totals
      let subtotal = 0;
      const itemsData = dto.items.map((item) => {
        const qty = item.quantity || 1;
        const total = item.unitPrice * qty;
        subtotal += total;

        return {
          description: item.description,
          unitPrice: new Prisma.Decimal(item.unitPrice),
          quantity: qty,
          total: new Prisma.Decimal(total),
        };
      });

      const totalAmount = subtotal + tax - discount;

      const invoice = await tx.invoice.create({
        data: {
          tenantId,
          patientId: dto.patientId,
          totalAmount: new Prisma.Decimal(totalAmount),
          taxAmount: new Prisma.Decimal(tax),
          discountAmount: new Prisma.Decimal(discount),
          status: 'UNPAID',
          dueDate: new Date(dto.dueDate),
          items: {
            create: itemsData,
          },
        },
        include: {
          items: true,
        },
      });

      AuditLogger.log(
        'CREATE',
        'INVOICE',
        { tenantId, userId: 'SYSTEM' },
        `Invoice ${invoice.id} created for patient ${dto.patientId} total amount ${totalAmount}`
      );

      return invoice;
    });
  }

  async recordPayment(
    tenantId: string,
    invoiceId: string,
    dto: {
      amount: number;
      paymentMethod: string;
      transactionId?: string;
    }
  ) {
    const invoice = await this.prisma.tenantClient.invoice.findFirst({
      where: { id: invoiceId },
      include: { payments: true },
    });

    if (!invoice) {
      throw new NotFoundException('Invoice record not found.');
    }

    return this.prisma.$transaction(async (tx) => {
      // 1. Create Payment
      await tx.payment.create({
        data: {
          tenantId,
          invoiceId,
          amount: new Prisma.Decimal(dto.amount),
          paymentMethod: dto.paymentMethod,
          transactionId: dto.transactionId || null,
          status: 'SUCCESS',
        },
      });

      // 2. Query all successful payments
      const payments = await tx.payment.findMany({
        where: { invoiceId, status: 'SUCCESS' },
      });

      const totalPaid = payments.reduce((acc, p) => acc + Number(p.amount), 0);
      const totalInvoice = Number(invoice.totalAmount);

      let nextStatus: any = 'UNPAID';
      if (totalPaid >= totalInvoice) {
        nextStatus = 'PAID';
      } else if (totalPaid > 0) {
        nextStatus = 'PARTIALLY_PAID';
      }

      const updated = await tx.invoice.update({
        where: { id: invoiceId },
        data: { status: nextStatus },
        include: { payments: true, items: true },
      });

      AuditLogger.log(
        'UPDATE',
        'INVOICE',
        { tenantId, userId: 'BILLING_CLERK' },
        `Payment of ${dto.amount} recorded for invoice ${invoiceId}. Status is now ${nextStatus}.`
      );

      return updated;
    });
  }

  async adjudicateClaim(
    tenantId: string,
    id: string,
    dto: {
      provider: string;
      policyNo: string;
      coinsurancePercent: number;
    }
  ) {
    const invoice = await this.prisma.tenantClient.invoice.findFirst({
      where: { id },
    });

    if (!invoice) {
      throw new NotFoundException('Invoice record not found.');
    }

    const total = Number(invoice.totalAmount);
    const pct = dto.coinsurancePercent / 100;
    const coveredAmount = parseFloat((total * pct).toFixed(2));
    const copay = parseFloat((total - coveredAmount).toFixed(2));

    const claimDetails = {
      claimRef: `CLM-${Math.floor(100000 + Math.random() * 900000)}`,
      provider: dto.provider,
      policyNo: dto.policyNo,
      status: 'APPROVED',
      coveredAmount,
      copay,
      submittedAt: new Date().toISOString(),
    };

    const updated = await this.prisma.tenantClient.invoice.update({
      where: { id },
      data: {
        insuranceClaim: claimDetails,
        // Update total outstanding to matches copay if insurance pays coveredAmount directly
        totalAmount: new Prisma.Decimal(copay),
      },
    });

    AuditLogger.log(
      'UPDATE',
      'INVOICE',
      { tenantId, userId: 'BILLING_CLERK' },
      `Insurance claim approved for invoice ${id} under provider ${dto.provider}. Patient responsibility set to ${copay}.`
    );

    return updated;
  }
}
