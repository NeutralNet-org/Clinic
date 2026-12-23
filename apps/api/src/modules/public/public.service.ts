import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class PublicService {
  constructor(private readonly prisma: PrismaService) {}

  async getClinicInfo(tenantId: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      include: { config: true },
    });
    if (!tenant) {
      throw new NotFoundException('Clinic not found');
    }
    return {
      id: tenant.id,
      name: tenant.name,
      subdomain: tenant.subdomain,
      customDomain: tenant.customDomain,
      config: tenant.config,
    };
  }

  async getDoctors(tenantId: string) {
    return this.prisma.tenantClient.doctor.findMany({
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        department: {
          select: {
            id: true,
            name: true,
            description: true,
          },
        },
      },
    });
  }

  async getServices(tenantId: string) {
    return this.prisma.tenantClient.department.findMany({});
  }

  async getFaqs(tenantId: string) {
    return this.prisma.tenantClient.knowledgeBase.findMany({
      where: { contentType: 'TEXT' },
      select: {
        id: true,
        title: true,
        content: true,
      },
    });
  }

  async bookAppointment(
    tenantId: string,
    dto: {
      email: string;
      firstName: string;
      lastName: string;
      phone: string;
      doctorId: string;
      startTime: string;
    }
  ) {
    const doctor = await this.prisma.tenantClient.doctor.findUnique({
      where: { id: dto.doctorId },
    });
    if (!doctor) {
      throw new NotFoundException('Doctor not found');
    }

    const parsedStartTime = new Date(dto.startTime);
    const parsedEndTime = new Date(parsedStartTime.getTime() + 30 * 60 * 1000);

    return this.prisma.$transaction(async (tx) => {
      let user = await tx.user.findFirst({
        where: { tenantId, email: dto.email.toLowerCase() },
      });

      let patient;

      if (!user) {
        let patientRole = await tx.role.findFirst({ where: { name: 'PATIENT' } });
        if (!patientRole) {
          patientRole = await tx.role.create({
            data: { name: 'PATIENT', description: 'Patient Role' },
          });
        }

        user = await tx.user.create({
          data: {
            tenantId,
            email: dto.email.toLowerCase(),
            passwordHash: '',
            firstName: dto.firstName,
            lastName: dto.lastName,
            phone: dto.phone,
            roleId: patientRole.id,
          },
        });

        const dateStr = new Date().toISOString().slice(0, 7).replace('-', '');
        const randStr = Math.floor(1000 + Math.random() * 9000).toString();
        const mrn = `CLI-${dateStr}-${randStr}`;

        patient = await tx.patient.create({
          data: {
            tenantId,
            userId: user.id,
            medicalRecordNumber: mrn,
          },
        });
      } else {
        patient = await tx.patient.findFirst({
          where: { tenantId, userId: user.id },
        });
        if (!patient) {
          const dateStr = new Date().toISOString().slice(0, 7).replace('-', '');
          const randStr = Math.floor(1000 + Math.random() * 9000).toString();
          const mrn = `CLI-${dateStr}-${randStr}`;

          patient = await tx.patient.create({
            data: {
              tenantId,
              userId: user.id,
              medicalRecordNumber: mrn,
            },
          });
        }
      }

      const appointment = await tx.appointment.create({
        data: {
          tenantId,
          patientId: patient.id,
          doctorId: dto.doctorId,
          startTime: parsedStartTime,
          endTime: parsedEndTime,
          status: 'PENDING',
          notes: 'Online self-booking submission.',
        },
      });

      return {
        appointmentId: appointment.id,
        mrn: patient.medicalRecordNumber,
        status: appointment.status,
      };
    });
  }

  async chatWithAi(tenantId: string, message: string) {
    const kb = await this.prisma.tenantClient.knowledgeBase.findMany({
      where: { contentType: 'TEXT' }
    });

    const lowercaseMessage = message.toLowerCase();
    
    if (lowercaseMessage.includes('hour') || lowercaseMessage.includes('open') || lowercaseMessage.includes('close')) {
      const match = kb.find(f => f.title.toLowerCase().includes('hours'));
      return match ? match.content : "We are open Monday to Friday from 8:00 AM to 6:00 PM.";
    }
    if (lowercaseMessage.includes('insurance') || lowercaseMessage.includes('pay') || lowercaseMessage.includes('accept')) {
      const match = kb.find(f => f.title.toLowerCase().includes('insurance'));
      return match ? match.content : "Yes, we accept major insurance providers.";
    }
    if (lowercaseMessage.includes('location') || lowercaseMessage.includes('address') || lowercaseMessage.includes('where')) {
      const match = kb.find(f => f.title.toLowerCase().includes('located'));
      return match ? match.content : "We are located at 123 Healthcare Blvd, Suite 100, Medical District.";
    }
    if (lowercaseMessage.includes('book') || lowercaseMessage.includes('schedule') || lowercaseMessage.includes('appointment')) {
      return "You can book directly on our website through the 'Book Appointment' page, or call us at (555) 019-2834.";
    }

    return "Thank you for reaching out to ClinicAI. I can guide you on clinic hours, location, accepted insurance, or online booking. For other medical queries, please contact our reception directly at (555) 019-2834.";
  }
}
