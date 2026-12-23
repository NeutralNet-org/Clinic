import { Controller, Get, Post, Body, Req } from '@nestjs/common';
import { PublicService } from './public.service';
import type { Request } from 'express';

@Controller('public')
export class PublicController {
  constructor(private readonly publicService: PublicService) {}

  @Get('info')
  async getInfo(@Req() req: Request) {
    const tenantId = (req as any).tenantId;
    return this.publicService.getClinicInfo(tenantId);
  }

  @Get('doctors')
  async getDoctors(@Req() req: Request) {
    const tenantId = (req as any).tenantId;
    return this.publicService.getDoctors(tenantId);
  }

  @Get('services')
  async getServices(@Req() req: Request) {
    const tenantId = (req as any).tenantId;
    return this.publicService.getServices(tenantId);
  }

  @Get('faqs')
  async getFaqs(@Req() req: Request) {
    const tenantId = (req as any).tenantId;
    return this.publicService.getFaqs(tenantId);
  }

  @Post('book')
  async book(
    @Req() req: Request,
    @Body() dto: {
      email: string;
      firstName: string;
      lastName: string;
      phone: string;
      doctorId: string;
      startTime: string;
    }
  ) {
    const tenantId = (req as any).tenantId;
    return this.publicService.bookAppointment(tenantId, dto);
  }

  @Post('ai-chat')
  async aiChat(
    @Req() req: Request,
    @Body() dto: { message: string }
  ) {
    const tenantId = (req as any).tenantId;
    const response = await this.publicService.chatWithAi(tenantId, dto.message);
    return { response };
  }
}
