import { Body, Controller, Delete, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { InvitationService } from './invitation.service';
import { AcceptInvitationDto, CreateInvitationDto } from './dto/invitation.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('invitations')
export class InvitationController {
  constructor(private readonly service: InvitationService) {}

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT')
  list(@Req() req: any) {
    return this.service.list(req.user.tenantId);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT')
  create(@Req() req: any, @Body() dto: CreateInvitationDto) {
    return this.service.create(req.user.sub, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT')
  revoke(@Req() req: any, @Param('id') id: string) {
    return this.service.revoke(req.user.sub, id);
  }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('accept')
  accept(@Body() dto: AcceptInvitationDto) {
    return this.service.accept(dto);
  }
}
