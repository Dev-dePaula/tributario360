import { Body, Controller, Get, Param, Patch, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { UserService } from './user.service';
import { UpdateUserDto } from './dto/update-user.dto';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UserController {
  constructor(private readonly service: UserService) {}

  @Get()
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT', 'CONTADOR')
  list(@Req() req: any) {
    return this.service.list(req.user.tenantId);
  }

  @Patch(':id')
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT')
  update(@Req() req: any, @Param('id') id: string, @Body() dto: UpdateUserDto) {
    return this.service.update(req.user.sub, id, dto);
  }
}
