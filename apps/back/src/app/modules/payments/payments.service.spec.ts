import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Payment } from './entities/payment.entity';
import { PaymentsService } from './payments.service';

function makeRepoMock() {
  return {
    find: vi.fn(),
    findOneBy: vi.fn(),
    create: vi.fn((data: Partial<Payment>) => data as Payment),
    save: vi.fn(async (data: Payment) => ({ ...data, id: data.id || 'pay-1' })),
    merge: vi.fn((t: Payment, p: Partial<Payment>) => ({ ...t, ...p })),
    delete: vi.fn(),
  };
}

describe('PaymentsService', () => {
  let repo: ReturnType<typeof makeRepoMock>;
  let service: PaymentsService;

  beforeEach(() => {
    repo = makeRepoMock();
    service = new PaymentsService(repo as never);
  });

  it('filters payments and validates positive amount', async () => {
    repo.find.mockResolvedValue([]);
    await service.findAll({ reservationId: 'r1', status: 'Pendiente' });
    expect(repo.find).toHaveBeenCalled();

    expect(() =>
      service.create({ reservation_id: 'r1', amount_cop: 0 }),
    ).toThrow(BadRequestException);

    const created = await service.create({
      reservation_id: 'r1',
      amount_cop: 95000,
      due_at: new Date().toISOString(),
    });
    expect(created.status).toBe('Pendiente');
  });

  it('marks payment as paid and prevents double payment', async () => {
    const payment = {
      id: 'pay-1',
      reservation_id: 'r1',
      amount_cop: 95000,
      status: 'Pendiente',
      method: 'PSE',
      due_at: null,
      paid_at: null,
      external_ref: null,
    } as Payment;
    repo.findOneBy.mockResolvedValue(payment);

    const paid = await service.markAsPaid('pay-1', 'EXT-999');
    expect(paid.status).toBe('Pagado');
    expect(paid.external_ref).toBe('EXT-999');

    await expect(service.markAsPaid('pay-1')).rejects.toThrow(
      BadRequestException,
    );
  });

  it('updates and deletes payment', async () => {
    repo.findOneBy.mockResolvedValue({
      id: 'pay-1',
      due_at: null,
      paid_at: null,
    } as Payment);
    await expect(
      service.update('pay-1', { method: 'Tarjeta', amount_cop: 100000 }),
    ).resolves.toBeDefined();

    await expect(
      service.update('pay-1', { amount_cop: -10 }),
    ).rejects.toThrow(BadRequestException);

    repo.findOneBy.mockResolvedValueOnce(null);
    await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);

    repo.delete.mockResolvedValueOnce({ affected: 0 });
    await expect(service.remove('missing')).rejects.toThrow(NotFoundException);

    repo.delete.mockResolvedValueOnce({ affected: 1 });
    await expect(service.remove('pay-1')).resolves.toBeUndefined();
  });
});
