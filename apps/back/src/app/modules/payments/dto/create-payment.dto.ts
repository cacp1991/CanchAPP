import { PaymentStatus } from '../entities/payment.entity';

export class CreatePaymentDto {
  reservation_id!: string;
  amount_cop!: number;
  status?: PaymentStatus;
  method?: string | null;
  due_at?: Date | string | null;
  external_ref?: string | null;
}
