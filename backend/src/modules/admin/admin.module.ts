import { Module } from '@nestjs/common';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';
import { WalletModule } from '../wallet/wallet.module';
import { DriversModule } from '../drivers/drivers.module';

@Module({
  imports: [WalletModule, DriversModule],
  providers: [AdminService],
  controllers: [AdminController],
})
export class AdminModule {}
