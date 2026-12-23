import { Controller, Get, Put, Body, Param, Query, Req, UseGuards } from '@nestjs/common';
import { LabService } from './lab.service';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/permissions.guard';
import { RequirePermissions } from '../../auth/permissions.decorator';
import type { Request } from 'express';

@Controller('labs')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class LabController {
  constructor(private readonly labService: LabService) {}

  @Get()
  @RequirePermissions('READ:LAB_REQUEST')
  async get(
    @Req() req: Request,
    @Query('patientId') patientId?: string,
    @Query('status') status?: string
  ) {
    const tenantId = (req as any).user.tenantId;
    return this.labService.getLabRequests(tenantId, patientId, status);
  }

  @Get('patient/:patientId/trends')
  @RequirePermissions('READ:LAB_REQUEST')
  async trends(@Req() req: Request, @Param('patientId') patientId: string) {
    const tenantId = (req as any).user.tenantId;
    return this.labService.getPatientTrends(tenantId, patientId);
  }

  @Get(':id')
  @RequirePermissions('READ:LAB_REQUEST')
  async getDetails(@Req() req: Request, @Param('id') id: string) {
    const tenantId = (req as any).user.tenantId;
    return this.labService.getLabRequestDetails(tenantId, id);
  }

  @Put(':id/sample')
  @RequirePermissions('UPDATE:LAB_REQUEST')
  async updateSample(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: { sampleStatus: string }
  ) {
    const tenantId = (req as any).user.tenantId;
    return this.labService.updateSampleStatus(tenantId, id, dto.sampleStatus);
  }

  @Put(':id/results')
  @RequirePermissions('UPDATE:LAB_REQUEST')
  async enterResults(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: any
  ) {
    const tenantId = (req as any).user.tenantId;
    return this.labService.enterLabResults(tenantId, id, dto);
  }

  @Put(':id/review')
  @RequirePermissions('UPDATE:LAB_REQUEST')
  async review(@Req() req: Request, @Param('id') id: string) {
    const tenantId = (req as any).user.tenantId;
    const doctorUserId = (req as any).user.id;
    return this.labService.reviewLabRequest(tenantId, id, doctorUserId);
  }
}
