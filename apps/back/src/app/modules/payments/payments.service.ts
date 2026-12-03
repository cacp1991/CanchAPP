import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { Payment, PaymentStatus } from './entities/payment.entity';

export interface PaymentFilterOptions {
  reservationId?: string;
  status?: PaymentStatus;
}

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,
  ) {}

  findAll(filters?: PaymentFilterOptions): Promise<Payment[]> {
    const where: FindOptionsWhere<Payment> = {};
    if (filters?.reservationId) where.reservation_id = filters.reservationId;
    if (filters?.status) where.status = filters.status;
    return this.paymentRepository.find({ where });
  }

  async findOne(id: string): Promise<Payment> {
    const payment = await this.paymentRepository.findOneBy({ id });
    if (!payment) {
      throw new NotFoundException(`Pago con id ${id} no encontrado`);
    }
    return payment;
  }

  create(data: CreatePaymentDto): Promise<Payment> {
    if (Number(data.amount_cop) <= 0) {
      throw new BadRequestException('El monto del pago debe ser mayor a cero');
    }

    const payment = this.paymentRepository.create({
      reservation_id: data.reservation_id,
      amount_cop: data.amount_cop,
      status: data.status ?? 'Pendiente',
      method: data.method ?? null,
      due_at: data.due_at ? new Date(data.due_at) : null,
      paid_at: null,
      external_ref: data.external_ref ?? null,
    });
    return this.paymentRepository.save(payment);
  }

  async update(id: string, data: UpdatePaymentDto): Promise<Payment> {
    const existing = await this.findOne(id);
    if (data.amount_cop !== undefined && Number(data.amount_cop) <= 0) {
      throw new BadRequestException('El monto del pago debe ser mayor a cero');
    }
    const patch: Partial<Payment> = {
      ...data,
      due_at:
        data.due_at === undefined
          ? existing.due_at
          : data.due_at
            ? new Date(data.due_at)
            : null,
      paid_at:
        data.paid_at === undefined
          ? existing.paid_at
          : data.paid_at
            ? new Date(data.paid_at)
            : null,
    };
    const merged = this.paymentRepository.merge(existing, patch);
    return this.paymentRepository.save(merged);
  }

  async markAsPaid(id: string, externalRef?: string): Promise<Payment> {
    const payment = await this.findOne(id);
    if (payment.status === 'Pagado') {
      throw new BadRequestException('El pago ya fue registrado como pagado');
    }
    payment.status = 'Pagado';
    payment.paid_at = new Date();
    if (externalRef) {
      payment.external_ref = externalRef;
    }
    return this.paymentRepository.save(payment);
  }

  async remove(id: string): Promise<void> {
    const result = await this.paymentRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Pago con id ${id} no encontrado`);
    }
  }
}
