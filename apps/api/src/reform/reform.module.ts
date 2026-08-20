import { Module } from '@nestjs/common';
import { ReformController } from './reform.controller';
import { ReformService } from './reform.service';

@Module({
  controllers: [ReformController],
  providers: [ReformService],
  exports: [ReformService],
})
export class ReformModule {}
