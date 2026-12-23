import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class PatientService {
  constructor(private readonly prisma: PrismaService) {}

  async searchPatients(tenantId: string, query?: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;
    const where: any = { tenantId };

    if (query) {
      where.OR = [
        { medicalRecordNumber: { contains: query, mode: 'insensitive' } },
        { user: { firstName: { contains: query, mode: 'insensitive' } } },
        { user: { lastName: { contains: query, mode: 'insensitive' } } },
        { user: { email: { contains: query, mode: 'insensitive' } } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.tenantClient.patient.findMany({
        where,
        skip,
        take: limit,
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              phone: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.tenantClient.patient.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  async registerPatient(
    tenantId: string,
    dto: {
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
    // Check if user email already exists for this tenant
    const existingUser = await this.prisma.user.findFirst({
      where: { tenantId, email: dto.email.toLowerCase() },
    });
    if (existingUser) {
      throw new ConflictException('Patient email already registered.');
    }

    return this.prisma.$transaction(async (tx) => {
      // Find role
      let patientRole = await tx.role.findFirst({ where: { name: 'PATIENT' } });
      if (!patientRole) {
        patientRole = await tx.role.create({
          data: { name: 'PATIENT', description: 'Patient Role' },
        });
      }

      // Create User
      const user = await tx.user.create({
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

      // Generate unique MRN
      const dateStr = new Date().toISOString().slice(0, 7).replace('-', '');
      const randStr = Math.floor(1000 + Math.random() * 9000).toString();
      const mrn = `CLI-${dateStr}-${randStr}`;

      // Create Patient
      const patient = await tx.patient.create({
        data: {
          tenantId,
          userId: user.id,
          medicalRecordNumber: mrn,
          bloodGroup: dto.bloodGroup,
          allergies: dto.allergies || [],
          chronicConditions: dto.chronicConditions || [],
          emergencyContactName: dto.emergencyContactName,
          emergencyContactPhone: dto.emergencyContactPhone,
          emergencyContactRelation: dto.emergencyContactRelation,
          insuranceProvider: dto.insuranceProvider,
          insurancePolicyNumber: dto.insurancePolicyNumber,
          familyHistory: [],
          vaccinationHistory: [],
        },
      });

      return patient;
    });
  }

  async getPatientById(tenantId: string, id: string) {
    const patient = await this.prisma.tenantClient.patient.findFirst({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
        documents: true,
      },
    });
    if (!patient) {
      throw new NotFoundException('Patient record not found.');
    }
    return patient;
  }

  async updatePatient(tenantId: string, id: string, dto: any) {
    const patient = await this.prisma.tenantClient.patient.findFirst({
      where: { id },
    });
    if (!patient) {
      throw new NotFoundException('Patient record not found.');
    }

    // Separate User fields and Patient fields
    const { firstName, lastName, phone, ...patientFields } = dto;

    return this.prisma.$transaction(async (tx) => {
      // Update User if profile exists
      if (patient.userId && (firstName || lastName || phone)) {
        await tx.user.update({
          where: { id: patient.userId },
          data: {
            firstName: firstName !== undefined ? firstName : undefined,
            lastName: lastName !== undefined ? lastName : undefined,
            phone: phone !== undefined ? phone : undefined,
          },
        });
      }

      // Update Patient record
      const updated = await tx.patient.update({
        where: { id },
        data: {
          bloodGroup: patientFields.bloodGroup !== undefined ? patientFields.bloodGroup : undefined,
          allergies: patientFields.allergies !== undefined ? patientFields.allergies : undefined,
          chronicConditions: patientFields.chronicConditions !== undefined ? patientFields.chronicConditions : undefined,
          emergencyContactName: patientFields.emergencyContactName !== undefined ? patientFields.emergencyContactName : undefined,
          emergencyContactPhone: patientFields.emergencyContactPhone !== undefined ? patientFields.emergencyContactPhone : undefined,
          emergencyContactRelation: patientFields.emergencyContactRelation !== undefined ? patientFields.emergencyContactRelation : undefined,
          insuranceProvider: patientFields.insuranceProvider !== undefined ? patientFields.insuranceProvider : undefined,
          insurancePolicyNumber: patientFields.insurancePolicyNumber !== undefined ? patientFields.insurancePolicyNumber : undefined,
          familyHistory: patientFields.familyHistory !== undefined ? patientFields.familyHistory : undefined,
          vaccinationHistory: patientFields.vaccinationHistory !== undefined ? patientFields.vaccinationHistory : undefined,
        },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              phone: true,
            },
          },
        },
      });

      return updated;
    });
  }

  async getPatientTimeline(tenantId: string, id: string) {
    const [appointments, consultations, prescriptions, labRequests] = await Promise.all([
      this.prisma.tenantClient.appointment.findMany({
        where: { patientId: id },
        orderBy: { startTime: 'desc' },
        include: {
          doctor: {
            include: {
              user: {
                select: { firstName: true, lastName: true },
              },
            },
          },
        },
      }),
      this.prisma.tenantClient.consultation.findMany({
        where: { patientId: id },
        orderBy: { createdAt: 'desc' },
        include: {
          doctor: {
            include: {
              user: {
                select: { firstName: true, lastName: true },
              },
            },
          },
        },
      }),
      this.prisma.tenantClient.prescription.findMany({
        where: { patientId: id },
        orderBy: { createdAt: 'desc' },
        include: {
          consultation: {
            include: {
              doctor: {
                include: {
                  user: {
                    select: { firstName: true, lastName: true },
                  },
                },
              },
            },
          },
        },
      }),
      this.prisma.tenantClient.labRequest.findMany({
        where: { patientId: id },
        orderBy: { createdAt: 'desc' },
        include: {
          consultation: {
            include: {
              doctor: {
                include: {
                  user: {
                    select: { firstName: true, lastName: true },
                  },
                },
              },
            },
          },
        },
      }),
    ]);

    return { appointments, consultations, prescriptions, labRequests };
  }

  async uploadDocument(
    tenantId: string,
    patientId: string,
    dto: { title: string; fileUrl: string; fileType: string }
  ) {
    const patient = await this.prisma.tenantClient.patient.findFirst({
      where: { id: patientId },
    });
    if (!patient) {
      throw new NotFoundException('Patient record not found.');
    }

    return this.prisma.tenantClient.patientDocument.create({
      data: {
        tenantId,
        patientId,
        title: dto.title,
        fileUrl: dto.fileUrl,
        fileType: dto.fileType,
      },
    });
  }

  async getDocuments(tenantId: string, patientId: string) {
    const patient = await this.prisma.tenantClient.patient.findFirst({
      where: { id: patientId },
    });
    if (!patient) {
      throw new NotFoundException('Patient record not found.');
    }

    return this.prisma.tenantClient.patientDocument.findMany({
      where: { patientId },
      orderBy: { uploadedAt: 'desc' },
    });
  }
}
