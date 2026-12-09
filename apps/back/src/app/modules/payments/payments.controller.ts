import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { Payment, PaymentStatus } from './entities/payment.entity';
import { PaymentsService } from './payments.service';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get()
  findAll(
    @Query('reservationId') reservationId?: string,
    @Query('status') status?: PaymentStatus,
  ): Promise<Payment[]> {
    return this.paymentsService.findAll({ reservationId, status });
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Payment> {
    return this.paymentsService.findOne(id);
  }

  @Post()
  create(@Body() data: CreatePaymentDto): Promise<Payment> {
    return this.paymentsService.create(data);
  }

  @Put(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: UpdatePaymentDto,
  ): Promise<Payment> {
    return this.paymentsService.update(id, data);
  }

  @Patch(':id/pay')
  markAsPaid(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body?: { external_ref?: string },
  ): Promise<Payment> {
    return this.paymentsService.markAsPaid(id, body?.external_ref);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.paymentsService.remove(id);
  }
}
