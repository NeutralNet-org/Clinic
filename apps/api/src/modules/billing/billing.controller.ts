import { Controller, Get, Post, Put, Body, Param, Query, Req, UseGuards } from '@nestjs/common';
import { BillingService } from './billing.service';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/permissions.guard';
import { RequirePermissions } from '../../auth/permissions.decorator';
import type { Request } from 'express';

@Controller('billing')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Get('invoices')
  @RequirePermissions('READ:BILLING')
  async getInvoices(
    @Req() req: Request,
    @Query('patientId') patientId?: string,
    @Query('status') status?: string
  ) {
    const tenantId = (req as any).user.tenantId;
    return this.billingService.getInvoices(tenantId, patientId, status);
  }

  @Get('invoices/:id')
  @RequirePermissions('READ:BILLING')
  async getInvoiceDetails(@Req() req: Request, @Param('id') id: string) {
    const tenantId = (req as any).user.tenantId;
    return this.billingService.getInvoiceDetails(tenantId, id);
  }

  @Post('invoices')
  @RequirePermissions('CREATE:BILLING')
  async createInvoice(@Req() req: Request, @Body() dto: any) {
    const tenantId = (req as any).user.tenantId;
    return this.billingService.createInvoice(tenantId, dto);
  }

  @Post('invoices/:id/payments')
  @RequirePermissions('UPDATE:BILLING')
  async recordPayment(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: any
  ) {
    const tenantId = (req as any).user.tenantId;
    return this.billingService.recordPayment(tenantId, id, dto);
  }

  @Put('invoices/:id/insurance')
  @RequirePermissions('UPDATE:BILLING')
  async adjudicateClaim(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: any
  ) {
    const tenantId = (req as any).user.tenantId;
    return this.billingService.adjudicateClaim(tenantId, id, dto);
  }
}
