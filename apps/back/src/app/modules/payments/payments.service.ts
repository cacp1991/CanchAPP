import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { Notification } from '../notifications/entities/notification.entity';
import { Reservation } from '../reservations/entities/reservation.entity';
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
    @Optional()
    @InjectRepository(Reservation)
    private readonly reservationRepository?: Repository<Reservation>,
    @Optional()
    @InjectRepository(Notification)
    private readonly notificationRepository?: Repository<Notification>,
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
    const savedPayment = await this.paymentRepository.save(payment);

    if (this.reservationRepository) {
      const reservation = await this.reservationRepository.findOneBy({
        id: savedPayment.reservation_id,
      });
      if (reservation && reservation.status !== 'Cancelada') {
        reservation.status = 'Confirmada';
        await this.reservationRepository.save(reservation);

        if (this.notificationRepository) {
          const notif = this.notificationRepository.create({
            user_id: reservation.user_id,
            category: 'reserva_confirmada',
            severity: 'success',
            title: 'Reserva confirmada',
            detail: `Tu pago de la reserva ${reservation.code} fue aprobado.`,
            reservation_id: reservation.id,
            tournament_id: null,
            is_read: false,
          });
          await this.notificationRepository.save(notif);
        }
      }
    }

    return savedPayment;
  }

  async remove(id: string): Promise<void> {
    const result = await this.paymentRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Pago con id ${id} no encontrado`);
    }
  }
}
