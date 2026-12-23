import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogger } from '@clinic/logger';

@Injectable()
export class AppointmentService {
  constructor(private readonly prisma: PrismaService) {}

  async getAppointments(tenantId: string, doctorId?: string, dateStr?: string) {
    const where: any = { tenantId };
    if (doctorId) {
      where.doctorId = doctorId;
    }
    if (dateStr) {
      const startOfDay = new Date(dateStr);
      startOfDay.setUTCHours(0, 0, 0, 0);
      const endOfDay = new Date(dateStr);
      endOfDay.setUTCHours(23, 59, 59, 999);

      where.startTime = {
        gte: startOfDay,
        lte: endOfDay,
      };
    }

    return this.prisma.tenantClient.appointment.findMany({
      where,
      include: {
        patient: {
          include: {
            user: {
              select: { firstName: true, lastName: true, email: true, phone: true },
            },
          },
        },
        doctor: {
          include: {
            user: {
              select: { firstName: true, lastName: true },
            },
          },
        },
      },
      orderBy: { startTime: 'asc' },
    });
  }

  async getAvailableSlots(tenantId: string, doctorId: string, dateStr: string) {
    // 1. Resolve clinic business hours from TenantConfig
    const config = await this.prisma.tenantClient.tenantConfig.findFirst({
      where: { tenantId },
    });

    let bizHours: any = {
      mondayToFriday: '8:00 AM - 6:00 PM',
      saturday: '9:00 AM - 1:00 PM',
      sunday: 'Closed',
    };

    if (config && config.businessHours) {
      bizHours = config.businessHours;
    }

    // 2. Parse day of week
    const targetDate = new Date(dateStr);
    const dayOfWeek = targetDate.getUTCDay(); // 0 = Sunday, 1 = Monday, etc.
    let dailyHours = '';

    if (dayOfWeek === 0) {
      dailyHours = bizHours.sunday || 'Closed';
    } else if (dayOfWeek === 6) {
      dailyHours = bizHours.saturday || '9:00 AM - 1:00 PM';
    } else {
      dailyHours = bizHours.mondayToFriday || '8:00 AM - 6:00 PM';
    }

    if (dailyHours.toLowerCase() === 'closed') {
      return []; // Clinic closed
    }

    // Parse dailyHours e.g. "8:00 AM - 6:00 PM"
    const matches = dailyHours.match(/(\d+):(\d+)\s*(AM|PM)\s*-\s*(\d+):(\d+)\s*(AM|PM)/i);
    let startHour = 8;
    let endHour = 18;

    if (matches) {
      let sh = parseInt(matches[1], 10);
      const sm = parseInt(matches[2], 10);
      const sampm = matches[3].toUpperCase();
      let eh = parseInt(matches[4], 10);
      const em = parseInt(matches[5], 10);
      const eampm = matches[6].toUpperCase();

      if (sampm === 'PM' && sh < 12) sh += 12;
      if (sampm === 'AM' && sh === 12) sh = 0;
      if (eampm === 'PM' && eh < 12) eh += 12;
      if (eampm === 'AM' && eh === 12) eh = 0;

      startHour = sh;
      endHour = eh;
    }

    // 3. Generate slots (30 min intervals)
    const slots: string[] = [];
    for (let h = startHour; h < endHour; h++) {
      slots.push(`${h.toString().padStart(2, '0')}:00`);
      slots.push(`${h.toString().padStart(2, '0')}:30`);
    }

    // 4. Fetch existing appointments
    const startOfDay = new Date(dateStr);
    startOfDay.setUTCHours(0, 0, 0, 0);
    const endOfDay = new Date(dateStr);
    endOfDay.setUTCHours(23, 59, 59, 999);

    const appointments = await this.prisma.tenantClient.appointment.findMany({
      where: {
        doctorId,
        startTime: { gte: startOfDay, lte: endOfDay },
        status: { not: 'CANCELLED' },
      },
      select: { startTime: true },
    });

    const occupiedSlots = appointments.map((appt) => {
      const date = new Date(appt.startTime);
      const hr = date.getUTCHours().toString().padStart(2, '0');
      const min = date.getUTCMinutes().toString().padStart(2, '0');
      return `${hr}:${min}`;
    });

    // 5. Filter free slots
    return slots.filter((s) => !occupiedSlots.includes(s));
  }

  async createAppointment(
    tenantId: string,
    dto: { patientId: string; doctorId: string; startTime: string; notes?: string }
  ) {
    const start = new Date(dto.startTime);
    const end = new Date(start.getTime() + 30 * 60 * 1000); // 30 mins slot

    // Check if slot overlaps
    const overlap = await this.prisma.tenantClient.appointment.findFirst({
      where: {
        doctorId: dto.doctorId,
        startTime: start,
        status: { not: 'CANCELLED' },
      },
    });

    if (overlap) {
      throw new BadRequestException('Selected appointment slot is already occupied.');
    }

    return this.prisma.$transaction(async (tx) => {
      const appt = await tx.appointment.create({
        data: {
          tenantId,
          patientId: dto.patientId,
          doctorId: dto.doctorId,
          startTime: start,
          endTime: end,
          notes: dto.notes,
          status: 'PENDING',
        },
        include: {
          patient: { include: { user: true } },
          doctor: { include: { user: true } },
        },
      });

      // Log notification trigger
      console.log(
        `[SIMULATED NOTIFICATION] Sent Email to ${appt.patient?.user?.email || 'N/A'} & SMS to ${appt.patient?.user?.phone || 'N/A'}: ` +
          `"Your appointment with Dr. ${appt.doctor?.user?.lastName || 'Staff'} has been requested for ${start.toLocaleDateString()} at ${start.toLocaleTimeString()}."`
      );

      AuditLogger.log('CREATE', 'APPOINTMENT', { tenantId, userId: 'SYSTEM' }, `Created for patient ${dto.patientId} with doctor ${dto.doctorId}`);

      return appt;
    });
  }

  async updateAppointmentStatus(tenantId: string, id: string, status: any) {
    const appt = await this.prisma.tenantClient.appointment.findFirst({
      where: { id },
      include: {
        patient: { include: { user: true } },
        doctor: { include: { user: true } },
      },
    });

    if (!appt) {
      throw new NotFoundException('Appointment record not found.');
    }

    const updated = await this.prisma.tenantClient.appointment.update({
      where: { id },
      data: { status },
    });

    // Log notification simulation based on new status
    let notificationText = '';
    if (status === 'CONFIRMED') {
      notificationText = `Your visit is checked-in at the reception desk. Please wait in the lounge.`;
    } else if (status === 'COMPLETED') {
      notificationText = `Your medical consultation is complete. Thank you for choosing us!`;
    } else if (status === 'CANCELLED') {
      notificationText = `Your scheduled appointment has been cancelled.`;
    }

    if (notificationText && appt.patient?.user) {
      console.log(
        `[SIMULATED NOTIFICATION] Sent Email to ${appt.patient.user?.email || 'N/A'} & SMS to ${appt.patient.user?.phone || 'N/A'}: ` +
          `"${notificationText}"`
      );
    }

    AuditLogger.log('UPDATE', 'APPOINTMENT', { tenantId, userId: 'STAFF' }, `Appointment ${id} status updated to ${status}`);

    return updated;
  }
}
