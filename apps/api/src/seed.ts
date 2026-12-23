const fs = require('fs');
const path = require('path');
const { neon } = require('@neondatabase/serverless');
const bcrypt = require('bcrypt');

function resolveDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const envPath = path.resolve(__dirname, '../.env');
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const match = line.match(/^DATABASE_URL\s*=\s*"?([^"\r\n]+)"?/);
      if (match) return match[1];
    }
  }
  throw new Error('DATABASE_URL environment variable is required');
}

const dbUrl = resolveDatabaseUrl();

async function main() {
  console.log('Seeding database via HTTPS Serverless SQL client...');
  const sql = neon(dbUrl);

  try {
    // 1. Seed Roles
    const roles = [
      { id: 'role-admin-id', name: 'ADMIN', desc: 'ADMIN Role' },
      { id: 'role-doctor-id', name: 'DOCTOR', desc: 'DOCTOR Role' },
      { id: 'role-receptionist-id', name: 'RECEPTIONIST', desc: 'RECEPTIONIST Role' },
      { id: 'role-patient-id', name: 'PATIENT', desc: 'PATIENT Role' },
    ];
    for (const r of roles) {
      await sql`INSERT INTO "Role" (id, name, description) VALUES (${r.id}, ${r.name}, ${r.desc}) ON CONFLICT (id) DO NOTHING`;
    }
    console.log('Seeded Roles.');

    // 2. Seed Permissions
    const permissions = [
      { id: 'perm-create-patient', action: 'CREATE', resource: 'PATIENT' },
      { id: 'perm-read-patient', action: 'READ', resource: 'PATIENT' },
      { id: 'perm-update-patient', action: 'UPDATE', resource: 'PATIENT' },
      { id: 'perm-delete-patient', action: 'DELETE', resource: 'PATIENT' },
      { id: 'perm-create-appointment', action: 'CREATE', resource: 'APPOINTMENT' },
      { id: 'perm-read-appointment', action: 'READ', resource: 'APPOINTMENT' },
      { id: 'perm-update-appointment', action: 'UPDATE', resource: 'APPOINTMENT' },
      { id: 'perm-delete-appointment', action: 'DELETE', resource: 'APPOINTMENT' },
      { id: 'perm-create-consultation', action: 'CREATE', resource: 'CONSULTATION' },
      { id: 'perm-read-consultation', action: 'READ', resource: 'CONSULTATION' },
      { id: 'perm-update-consultation', action: 'UPDATE', resource: 'CONSULTATION' },
      { id: 'perm-create-prescription', action: 'CREATE', resource: 'PRESCRIPTION' },
      { id: 'perm-read-prescription', action: 'READ', resource: 'PRESCRIPTION' },
      { id: 'perm-update-prescription', action: 'UPDATE', resource: 'PRESCRIPTION' },
      { id: 'perm-create-lab-request', action: 'CREATE', resource: 'LAB_REQUEST' },
      { id: 'perm-read-lab-request', action: 'READ', resource: 'LAB_REQUEST' },
      { id: 'perm-update-lab-request', action: 'UPDATE', resource: 'LAB_REQUEST' },
      { id: 'perm-create-invoice', action: 'CREATE', resource: 'INVOICE' },
      { id: 'perm-read-invoice', action: 'READ', resource: 'INVOICE' },
      { id: 'perm-update-invoice', action: 'UPDATE', resource: 'INVOICE' },
      { id: 'perm-create-payment', action: 'CREATE', resource: 'PAYMENT' },
      { id: 'perm-read-payment', action: 'READ', resource: 'PAYMENT' },
      { id: 'perm-manage-tenant', action: 'MANAGE', resource: 'TENANT' },
      { id: 'perm-manage-staff', action: 'MANAGE', resource: 'STAFF' },
    ];
    for (const p of permissions) {
      await sql`INSERT INTO "Permission" (id, action, resource, description) VALUES (${p.id}, ${p.action}, ${p.resource}, ${p.action + ' permission on ' + p.resource}) ON CONFLICT (id) DO NOTHING`;
    }
    console.log('Seeded Permissions.');

    // 3. Map Permissions to ADMIN
    for (const p of permissions) {
      await sql`INSERT INTO "RolePermission" ("roleId", "permissionId") VALUES ('role-admin-id', ${p.id}) ON CONFLICT DO NOTHING`;
    }
    console.log('Mapped permissions to ADMIN.');

    // 4. Create default Tenant and Config
    // First, let's delete existing default tenant to ensure clean state
    await sql`DELETE FROM "Tenant" WHERE subdomain = 'default'`;
    
    await sql`INSERT INTO "Tenant" (id, name, subdomain, "isActive", "createdAt", "updatedAt") VALUES ('tenant-default-id', 'Apex Health Center', 'default', true, NOW(), NOW())`;
    
    const bizHours = JSON.stringify({
      mondayToFriday: '8:00 AM - 6:00 PM',
      saturday: '9:00 AM - 1:00 PM',
      sunday: 'Closed'
    });
    
    await sql`INSERT INTO "TenantConfig" (id, "tenantId", "primaryColor", "secondaryColor", "logoUrl", "clinicPhone", "clinicEmail", "clinicAddress", "businessHours") VALUES ('config-default-id', 'tenant-default-id', '#0d9488', '#0f766e', 'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&q=80&w=200&h=200', '(555) 019-2834', 'contact@apexhealth.com', '123 Healthcare Blvd, Suite 100, Medical District', ${bizHours})`;
    
    console.log('Seeded Tenant and Config.');

    // 5. Seed Departments
    const depts = [
      { id: 'dept-gen-id', name: 'General Medicine', desc: 'Primary care, physicals, and chronic disease management.' },
      { id: 'dept-ped-id', name: 'Pediatrics', desc: 'Specialized healthcare for infants, children, and adolescents.' },
      { id: 'dept-pt-id', name: 'Physical Therapy', desc: 'Rehabilitation services, sports injury recovery, and mobility enhancement.' },
    ];
    for (const d of depts) {
      await sql`INSERT INTO "Department" (id, "tenantId", name, description) VALUES (${d.id}, 'tenant-default-id', ${d.name}, ${d.desc}) ON CONFLICT (id) DO NOTHING`;
    }
    console.log('Seeded Departments.');

    // 6. Seed Users & Doctors
    const passwordHash = await bcrypt.hash('password123', 10);
    
    // Seed Doctors
    const docs = [
      { userId: 'user-doc1-id', docId: 'doc1-id', email: 'dr.charles@apexhealth.com', first: 'Charles', last: 'Aris', license: 'LIC-12345-GP', specialty: 'General Practitioner', fee: '50.00', deptId: 'dept-gen-id' },
      { userId: 'user-doc2-id', docId: 'doc2-id', email: 'dr.sarah@apexhealth.com', first: 'Sarah', last: 'Conor', license: 'LIC-67890-PD', specialty: 'Pediatrician', fee: '65.00', deptId: 'dept-ped-id' },
      { userId: 'user-doc3-id', docId: 'doc3-id', email: 'dr.john@apexhealth.com', first: 'John', last: 'Doe', license: 'LIC-54321-PT', specialty: 'Physical Therapist', fee: '60.00', deptId: 'dept-pt-id' },
    ];

    for (const d of docs) {
      await sql`INSERT INTO "User" (id, "tenantId", email, "passwordHash", "firstName", "lastName", "roleId", "isActive", "createdAt", "updatedAt") VALUES (${d.userId}, 'tenant-default-id', ${d.email}, ${passwordHash}, ${d.first}, ${d.last}, 'role-doctor-id', true, NOW(), NOW())`;
      await sql`INSERT INTO "Doctor" (id, "userId", "licenseNumber", specialization, "consultationFee", "departmentId") VALUES (${d.docId}, ${d.userId}, ${d.license}, ${d.specialty}, ${d.fee}, ${d.deptId})`;
    }
    console.log('Seeded Doctor Users and Profiles.');

    // Seed Admin
    await sql`INSERT INTO "User" (id, "tenantId", email, "passwordHash", "firstName", "lastName", "roleId", "isActive", "createdAt", "updatedAt") VALUES ('user-admin-id', 'tenant-default-id', 'admin@apexhealth.com', ${passwordHash}, 'Apex', 'Administrator', 'role-admin-id', true, NOW(), NOW())`;
    console.log('Seeded Admin User.');

    // 7. Seed FAQs
    const faqs = [
      { id: 'faq-1-id', title: 'What are your business hours?', content: 'We are open Monday to Friday from 8:00 AM to 6:00 PM, and Saturday from 9:00 AM to 1:00 PM.' },
      { id: 'faq-2-id', title: 'Do you accept insurance?', content: 'Yes, we accept major insurance providers, including Blue Cross Blue Shield, Aetna, Cigna, and UnitedHealthcare.' },
      { id: 'faq-3-id', title: 'Where is the clinic located?', content: 'Apex Health Center is located at 123 Healthcare Blvd, Suite 100, Medical District.' },
      { id: 'faq-4-id', title: 'How do I schedule an appointment?', content: 'You can book directly on our website through the "Book Appointment" page, or call us at (555) 019-2834.' },
    ];
    for (const f of faqs) {
      await sql`INSERT INTO "KnowledgeBase" (id, "tenantId", title, "contentType", content, "createdAt", "updatedAt") VALUES (${f.id}, 'tenant-default-id', ${f.title}, 'TEXT', ${f.content}, NOW(), NOW())`;
    }
    console.log('Seeded FAQs.');

    console.log('Database seeding successfully finished!');
  } catch (err) {
    console.error('Seeding failed:', err);
    process.exit(1);
  }
}

main();
