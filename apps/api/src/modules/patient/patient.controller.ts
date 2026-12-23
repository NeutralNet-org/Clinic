import { Controller, Get, Post, Put, Body, Param, Query, Req, UseGuards } from '@nestjs/common';
import { PatientService } from './patient.service';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/permissions.guard';
import { RequirePermissions } from '../../auth/permissions.decorator';
import type { Request } from 'express';

@Controller('patients')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class PatientController {
  constructor(private readonly patientService: PatientService) {}

  @Get()
  @RequirePermissions('READ:PATIENT')
  async search(
    @Req() req: Request,
    @Query('q') query?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string
  ) {
    const tenantId = (req as any).user.tenantId;
    const pageNum = page ? parseInt(page, 10) : 1;
    const limitNum = limit ? parseInt(limit, 10) : 10;
    return this.patientService.searchPatients(tenantId, query, pageNum, limitNum);
  }

  @Post()
  @RequirePermissions('CREATE:PATIENT')
  async register(
    @Req() req: Request,
    @Body() dto: {
      email: string;
      firstName: string;
      lastName: string;
      phone?: string;
      bloodGroup?: string;
      allergies?: string[];
      chronicConditions?: string[];
      emergencyContactName?: string;
      emergencyContactPhone?: string;
      emergencyContactRelation?: string;
      insuranceProvider?: string;
      insurancePolicyNumber?: string;
    }
  ) {
    const tenantId = (req as any).user.tenantId;
    return this.patientService.registerPatient(tenantId, dto);
  }

  @Get(':id')
  @RequirePermissions('READ:PATIENT')
  async getById(@Req() req: Request, @Param('id') id: string) {
    const tenantId = (req as any).user.tenantId;
    return this.patientService.getPatientById(tenantId, id);
  }

  @Put(':id')
  @RequirePermissions('UPDATE:PATIENT')
  async update(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: any
  ) {
    const tenantId = (req as any).user.tenantId;
    return this.patientService.updatePatient(tenantId, id, dto);
  }

  @Get(':id/timeline')
  @RequirePermissions('READ:PATIENT')
  async getTimeline(@Req() req: Request, @Param('id') id: string) {
    const tenantId = (req as any).user.tenantId;
    return this.patientService.getPatientTimeline(tenantId, id);
  }

  @Post(':id/documents')
  @RequirePermissions('UPDATE:PATIENT')
  async uploadDoc(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: { title: string; fileUrl: string; fileType: string }
  ) {
    const tenantId = (req as any).user.tenantId;
    return this.patientService.uploadDocument(tenantId, id, dto);
  }

  @Get(':id/documents')
  @RequirePermissions('READ:PATIENT')
  async getDocs(@Req() req: Request, @Param('id') id: string) {
    const tenantId = (req as any).user.tenantId;
    return this.patientService.getDocuments(tenantId, id);
  }
}
