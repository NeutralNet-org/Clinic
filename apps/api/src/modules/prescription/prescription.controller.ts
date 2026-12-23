import { Controller, Get, Post, Put, Body, Param, Query, Req, UseGuards } from '@nestjs/common';
import { PrescriptionService } from './prescription.service';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/permissions.guard';
import { RequirePermissions } from '../../auth/permissions.decorator';
import type { Request } from 'express';

@Controller('prescriptions')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class PrescriptionController {
  constructor(private readonly prescriptionService: PrescriptionService) {}

  @Get()
  @RequirePermissions('READ:PRESCRIPTION')
  async get(
    @Req() req: Request,
    @Query('patientId') patientId?: string,
    @Query('status') status?: string
  ) {
    const tenantId = (req as any).user.tenantId;
    return this.prescriptionService.getPrescriptions(tenantId, patientId, status);
  }

  @Get('inventory')
  @RequirePermissions('READ:PRESCRIPTION')
  async inventory(@Req() req: Request) {
    const tenantId = (req as any).user.tenantId;
    return this.prescriptionService.getInventory(tenantId);
  }

  @Get(':id')
  @RequirePermissions('READ:PRESCRIPTION')
  async getDetails(@Req() req: Request, @Param('id') id: string) {
    const tenantId = (req as any).user.tenantId;
    return this.prescriptionService.getPrescriptionDetails(tenantId, id);
  }

  @Post('check-interactions')
  @RequirePermissions('READ:PRESCRIPTION')
  async check(@Body() dto: { drugs: string[] }) {
    return this.prescriptionService.checkInteractions(dto.drugs);
  }

  @Put(':id/dispatch')
  @RequirePermissions('UPDATE:PRESCRIPTION')
  async dispatch(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: { pharmacyName: string }
  ) {
    const tenantId = (req as any).user.tenantId;
    return this.prescriptionService.dispatchPrescription(tenantId, id, dto.pharmacyName);
  }

  @Post(':id/renew')
  @RequirePermissions('READ:PRESCRIPTION')
  async renew(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: { refills: number }
  ) {
    const tenantId = (req as any).user.tenantId;
    return this.prescriptionService.requestRefill(tenantId, id, dto.refills);
  }

  @Put(':id/renew/:index/approve')
  @RequirePermissions('UPDATE:PRESCRIPTION')
  async approve(
    @Req() req: Request,
    @Param('id') id: string,
    @Param('index') index: string
  ) {
    const tenantId = (req as any).user.tenantId;
    return this.prescriptionService.approveRefill(tenantId, id, parseInt(index, 10));
  }

  @Put(':id/dispense')
  @RequirePermissions('UPDATE:PRESCRIPTION')
  async dispense(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: { lotNumber: string; expirationDate: string; pharmacistName: string }
  ) {
    const tenantId = (req as any).user.tenantId;
    return this.prescriptionService.dispensePrescription(tenantId, id, dto);
  }
}
