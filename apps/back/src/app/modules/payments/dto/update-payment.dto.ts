import { PaymentStatus } from '../entities/payment.entity';

export class UpdatePaymentDto {
  amount_cop?: number;
  status?: PaymentStatus;
  method?: string | null;
  due_at?: Date | string | null;
  paid_at?: Date | string | null;
  external_ref?: string | null;
}
