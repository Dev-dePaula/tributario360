import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { MfaService } from './mfa.service';
import { DisableMfaDto, EnableMfaDto } from './dto/mfa.dto';

@Controller('mfa')
@UseGuards(JwtAuthGuard)
export class MfaController {
  constructor(private readonly service: MfaService) {}

  @Post('setup')
  setup(@Req() req: any) {
    return this.service.setup(req.user.sub);
  }

  @Post('enable')
  enable(@Req() req: any, @Body() dto: EnableMfaDto) {
    return this.service.enable(req.user.sub, dto);
  }

  @Post('disable')
  disable(@Req() req: any, @Body() dto: DisableMfaDto) {
    return this.service.disable(req.user.sub, dto);
  }
}
