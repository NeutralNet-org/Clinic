import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogger } from '@clinic/logger';

@Injectable()
export class ConsultationService {
  constructor(private readonly prisma: PrismaService) {}

  async recordConsultation(
    tenantId: string,
    doctorUserId: string,
    dto: {
      appointmentId: string;
      patientId: string;
      symptoms: string;
      vitals: {
        bp?: string;
        hr?: number;
        temp?: number;
        weight?: number;
        height?: number;
      };
      diagnosis: string;
      clinicalNotes: string;
      treatmentPlan?: string;
      referralNotes?: string;
      prescriptions?: Array<{
        drugName: string;
        dosage: string;
        frequency: string;
        duration: string;
        instructions?: string;
        refillsAllowed?: number;
      }>;
      labRequests?: Array<{
        testName: string;
        notes?: string;
      }>;
    }
  ) {
    return this.prisma.$transaction(async (tx) => {
      // 0. Resolve doctor profile ID matching logged-in user id
      const doctor = await tx.doctor.findFirst({
        where: { userId: doctorUserId },
      });
      if (!doctor) {
        throw new BadRequestException('User is not registered as a doctor.');
      }

      // 1. Create Consultation
      const consult = await tx.consultation.create({
        data: {
          tenantId,
          appointmentId: dto.appointmentId,
          patientId: dto.patientId,
          doctorId: doctor.id,
          symptoms: dto.symptoms,
          vitals: dto.vitals || {},
          diagnosis: dto.diagnosis,
          clinicalNotes: dto.clinicalNotes,
          treatmentPlan: dto.treatmentPlan,
          referralNotes: dto.referralNotes,
        },
      });

      // 2. Update Appointment to COMPLETED
      await tx.appointment.update({
        where: { id: dto.appointmentId },
        data: { status: 'COMPLETED' },
      });

      // 3. Create Prescriptions if provided
      if (dto.prescriptions && dto.prescriptions.length > 0) {
        const rx = await tx.prescription.create({
          data: {
            tenantId,
            consultationId: consult.id,
            patientId: dto.patientId,
            status: 'ACTIVE',
            notes: 'E-Prescribed during consultation.',
          },
        });

        for (const item of dto.prescriptions) {
          await tx.prescriptionItem.create({
            data: {
              prescriptionId: rx.id,
              drugName: item.drugName,
              dosage: item.dosage,
              frequency: item.frequency,
              duration: item.duration,
              instructions: item.instructions,
              refillsAllowed: item.refillsAllowed || 0,
            },
          });
        }
      }

      // 4. Create Lab Requests if provided
      if (dto.labRequests && dto.labRequests.length > 0) {
        for (const lab of dto.labRequests) {
          await tx.labRequest.create({
            data: {
              tenantId,
              consultationId: consult.id,
              patientId: dto.patientId,
              testName: lab.testName,
              notes: lab.notes,
              status: 'PENDING',
            },
          });
        }
      }

      AuditLogger.log(
        'CREATE',
        'CONSULTATION',
        { tenantId, userId: doctorUserId },
        `Consultation created for patient ${dto.patientId} under appointment ${dto.appointmentId}`
      );

      return consult;
    });
  }

  async getConsultationDetails(tenantId: string, id: string) {
    const consult = await this.prisma.tenantClient.consultation.findFirst({
      where: { id },
      include: {
        patient: { include: { user: true } },
        doctor: { include: { user: true } },
        prescriptions: { include: { items: true } },
        labRequests: true,
      },
    });

    if (!consult) {
      throw new NotFoundException('Consultation record not found.');
    }
    return consult;
  }

  async getPatientHistory(tenantId: string, patientId: string) {
    return this.prisma.tenantClient.consultation.findMany({
      where: { patientId },
      include: {
        doctor: {
          include: {
            user: { select: { firstName: true, lastName: true } },
          },
        },
        prescriptions: { include: { items: true } },
        labRequests: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getIcd10Codes() {
    return [
      { code: 'I10', description: 'Essential (primary) hypertension' },
      { code: 'E11.9', description: 'Type 2 diabetes mellitus without complications' },
      { code: 'J00', description: 'Acute nasopharyngitis (common cold)' },
      { code: 'M54.5', description: 'Low back pain' },
      { code: 'J45.909', description: 'Unspecified asthma, uncomplicated' },
      { code: 'K21.9', description: 'Gastro-esophageal reflux disease without esophagitis' },
      { code: 'E78.5', description: 'Hyperlipidemia, unspecified' },
    ];
  }

  async getDrugsCatalog() {
    return [
      { name: 'Amoxicillin 500mg', class: 'Antibiotic' },
      { name: 'Lisinopril 10mg', class: 'ACE Inhibitor (Hypertension)' },
      { name: 'Metformin 850mg', class: 'Oral Hypoglycemic (Diabetes)' },
      { name: 'Ibuprofen 400mg', class: 'NSAID (Pain/Inflammation)' },
      { name: 'Atorvastatin 20mg', class: 'Statin (Cholesterol)' },
      { name: 'Albuterol HFA Inhaler', class: 'Bronchodilator (Asthma)' },
      { name: 'Omeprazole 20mg', class: 'PPI (Acid Reflux)' },
    ];
  }
}
