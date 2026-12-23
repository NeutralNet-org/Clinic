import { Controller, Get, Post, Body, Param, Req, UseGuards } from '@nestjs/common';
import { ConsultationService } from './consultation.service';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/permissions.guard';
import { RequirePermissions } from '../../auth/permissions.decorator';
import type { Request } from 'express';

@Controller('consultations')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ConsultationController {
  constructor(private readonly consultationService: ConsultationService) {}

  @Post()
  @RequirePermissions('CREATE:CONSULTATION')
  async record(
    @Req() req: Request,
    @Body() dto: any
  ) {
    const tenantId = (req as any).user.tenantId;
    const doctorUserId = (req as any).user.id;
    return this.consultationService.recordConsultation(tenantId, doctorUserId, dto);
  }

  @Get('icd10')
  @RequirePermissions('READ:CONSULTATION')
  async getIcd10() {
    return this.consultationService.getIcd10Codes();
  }

  @Get('drugs')
  @RequirePermissions('READ:CONSULTATION')
  async getDrugs() {
    return this.consultationService.getDrugsCatalog();
  }

  @Get('patient/:patientId')
  @RequirePermissions('READ:CONSULTATION')
  async getHistory(@Req() req: Request, @Param('patientId') patientId: string) {
    const tenantId = (req as any).user.tenantId;
    return this.consultationService.getPatientHistory(tenantId, patientId);
  }

  @Get(':id')
  @RequirePermissions('READ:CONSULTATION')
  async getDetails(@Req() req: Request, @Param('id') id: string) {
    const tenantId = (req as any).user.tenantId;
    return this.consultationService.getConsultationDetails(tenantId, id);
  }
}
