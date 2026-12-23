import { Controller, Get, Post, Put, Body, Query, Param, Req, UseGuards } from '@nestjs/common';
import { AppointmentService } from './appointment.service';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/permissions.guard';
import { RequirePermissions } from '../../auth/permissions.decorator';
import type { Request } from 'express';

@Controller('appointments')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class AppointmentController {
  constructor(private readonly appointmentService: AppointmentService) {}

  @Get()
  @RequirePermissions('READ:APPOINTMENT')
  async get(
    @Req() req: Request,
    @Query('doctorId') doctorId?: string,
    @Query('date') date?: string
  ) {
    const tenantId = (req as any).user.tenantId;
    return this.appointmentService.getAppointments(tenantId, doctorId, date);
  }

  @Get('slots')
  @RequirePermissions('READ:APPOINTMENT')
  async getSlots(
    @Req() req: Request,
    @Query('doctorId') doctorId: string,
    @Query('date') date: string
  ) {
    const tenantId = (req as any).user.tenantId;
    return this.appointmentService.getAvailableSlots(tenantId, doctorId, date);
  }

  @Post()
  @RequirePermissions('CREATE:APPOINTMENT')
  async create(
    @Req() req: Request,
    @Body() dto: { patientId: string; doctorId: string; startTime: string; notes?: string }
  ) {
    const tenantId = (req as any).user.tenantId;
    return this.appointmentService.createAppointment(tenantId, dto);
  }

  @Put(':id/status')
  @RequirePermissions('UPDATE:APPOINTMENT')
  async updateStatus(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: { status: string }
  ) {
    const tenantId = (req as any).user.tenantId;
    return this.appointmentService.updateAppointmentStatus(tenantId, id, dto.status);
  }
}
