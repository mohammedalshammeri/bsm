import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { WalletTransactionDirection, WalletTransactionType, WithdrawalStatus, Prisma } from '@prisma/client';
import { paginate, PaginationDto } from '../../common/utils/pagination.util';
import { TrackingGateway } from '../tracking/tracking.gateway';

@Injectable()
export class WalletService {
  private readonly logger = new Logger(WalletService.name);

  constructor(
    private prisma: PrismaService,
    private trackingGateway: TrackingGateway,
  ) {}

  async getWallet(userId: string) {
    const wallet = await this.prisma.wallet.findUnique({
      where: { userId },
    });
    if (!wallet) throw new NotFoundException('Wallet not found');
    return wallet;
  }

  async getTransactions(userId: string, pagination: PaginationDto) {
    const wallet = await this.prisma.wallet.findUniqueOrThrow({ where: { userId } });

    const [data, total] = await this.prisma.$transaction([
      this.prisma.walletTransaction.findMany({
        where: { walletId: wallet.id },
        orderBy: { createdAt: 'desc' },
        skip: pagination.skip,
        take: pagination.limit,
        include: {
          order: { select: { orderNumber: true } },
        },
      }),
      this.prisma.walletTransaction.count({ where: { walletId: wallet.id } }),
    ]);

    return paginate(data, total, pagination);
  }

  async credit(
    userId: string,
    amount: number,
    type: WalletTransactionType,
    orderId?: string,
    description?: string,
    reference?: string,
  ) {
    return this.transact(userId, amount, WalletTransactionDirection.CREDIT, type, orderId, description, reference);
  }

  async debit(
    userId: string,
    amount: number,
    type: WalletTransactionType,
    orderId?: string,
    description?: string,
    reference?: string,
  ) {
    return this.transact(userId, amount, WalletTransactionDirection.DEBIT, type, orderId, description, reference);
  }

  private async transact(
    userId: string,
    amount: number,
    direction: WalletTransactionDirection,
    type: WalletTransactionType,
    orderId?: string,
    description?: string,
    reference?: string,
  ) {
    if (amount <= 0) throw new BadRequestException('Amount must be positive');

    return this.prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.findUniqueOrThrow({
        where: { userId },
      });

      const currentBalance = Number(wallet.availableBalance);

      if (direction === WalletTransactionDirection.DEBIT && currentBalance < amount) {
        throw new BadRequestException('Insufficient wallet balance');
      }

      const newBalance =
        direction === WalletTransactionDirection.CREDIT
          ? currentBalance + amount
          : currentBalance - amount;

      const updated = await tx.wallet.update({
        where: { userId },
        data: {
          availableBalance: newBalance,
          totalBalance:
            direction === WalletTransactionDirection.CREDIT
              ? { increment: amount }
              : { decrement: amount },
        },
      });

      await tx.walletTransaction.create({
        data: {
          walletId: wallet.id,
          orderId,
          type,
          direction,
          amount,
          balanceBefore: currentBalance,
          balanceAfter: newBalance,
          description,
          reference,
        },
      });

      return updated;
    });
  }

  async requestWithdrawal(userId: string, dto: {
    amount: number;
    bankName?: string;
    accountNumber?: string;
    accountName?: string;
    iban?: string;
  }) {
    const wallet = await this.prisma.wallet.findUniqueOrThrow({ where: { userId } });

    if (Number(wallet.availableBalance) < dto.amount) {
      throw new BadRequestException('Insufficient balance for withdrawal');
    }

    if (dto.amount < 10) {
      throw new BadRequestException('Minimum withdrawal amount is 10 SAR');
    }

    const pending = await this.prisma.withdrawalRequest.findFirst({
      where: { walletId: wallet.id, status: 'PENDING' },
    });
    if (pending) {
      throw new BadRequestException('You already have a pending withdrawal request');
    }

    const fee = this.calculateWithdrawalFee(dto.amount);
    const netAmount = dto.amount - fee;

    return this.prisma.$transaction(async (tx) => {
      const request = await tx.withdrawalRequest.create({
        data: {
          walletId: wallet.id,
          amount: dto.amount,
          fee,
          netAmount,
          bankName: dto.bankName,
          accountNumber: dto.accountNumber,
          accountName: dto.accountName,
          iban: dto.iban,
        },
      });

      await tx.wallet.update({
        where: { userId },
        data: {
          availableBalance: { decrement: dto.amount },
          pendingBalance: { increment: dto.amount },
        },
      });

      await tx.walletTransaction.create({
        data: {
          walletId: wallet.id,
          type: WalletTransactionType.WITHDRAWAL_REQUEST,
          direction: WalletTransactionDirection.DEBIT,
          amount: dto.amount,
          balanceBefore: Number(wallet.availableBalance),
          balanceAfter: Number(wallet.availableBalance) - dto.amount,
          description: `Withdrawal request #${request.id.slice(0, 8)}`,
        },
      });

      return request;
    });
  }

  async getWithdrawals(userId: string, pagination: PaginationDto) {
    const wallet = await this.prisma.wallet.findUniqueOrThrow({ where: { userId } });

    const [data, total] = await this.prisma.$transaction([
      this.prisma.withdrawalRequest.findMany({
        where: { walletId: wallet.id },
        orderBy: { createdAt: 'desc' },
        skip: pagination.skip,
        take: pagination.limit,
      }),
      this.prisma.withdrawalRequest.count({ where: { walletId: wallet.id } }),
    ]);

    return paginate(data, total, pagination);
  }

  async approveWithdrawal(withdrawalId: string, adminId: string) {
    return this.updateWithdrawalStatus(withdrawalId, WithdrawalStatus.APPROVED, adminId);
  }

  async rejectWithdrawal(withdrawalId: string, adminId: string, reason: string) {
    const withdrawal = await this.prisma.withdrawalRequest.findUniqueOrThrow({
      where: { id: withdrawalId },
      include: { wallet: true },
    });

    if (withdrawal.status !== WithdrawalStatus.PENDING) {
      throw new BadRequestException('Withdrawal is not in pending status');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.withdrawalRequest.update({
        where: { id: withdrawalId },
        data: { status: WithdrawalStatus.REJECTED, adminNote: reason, processedBy: adminId, processedAt: new Date() },
      });

      await tx.wallet.update({
        where: { id: withdrawal.walletId },
        data: {
          availableBalance: { increment: Number(withdrawal.amount) },
          pendingBalance: { decrement: Number(withdrawal.amount) },
        },
      });

      await tx.walletTransaction.create({
        data: {
          walletId: withdrawal.walletId,
          type: WalletTransactionType.REFUND,
          direction: WalletTransactionDirection.CREDIT,
          amount: Number(withdrawal.amount),
          balanceBefore: Number(withdrawal.wallet.availableBalance),
          balanceAfter: Number(withdrawal.wallet.availableBalance) + Number(withdrawal.amount),
          description: `Withdrawal rejected: ${reason}`,
        },
      });

      this.trackingGateway.emitWithdrawalStatusUpdate(withdrawal.wallet.userId, {
        status: 'REJECTED',
        reason,
      });

      return updated;
    });
  }

  async markWithdrawalPaid(withdrawalId: string, adminId: string) {
    return this.updateWithdrawalStatus(withdrawalId, WithdrawalStatus.PAID, adminId);
  }

  private async updateWithdrawalStatus(
    id: string,
    status: WithdrawalStatus,
    adminId: string,
  ) {
    const withdrawal = await this.prisma.withdrawalRequest.findUniqueOrThrow({
      where: { id },
      include: { wallet: true },
    });

    const updated = await this.prisma.withdrawalRequest.update({
      where: { id },
      data: { status, processedBy: adminId, processedAt: new Date() },
    });

    if (status === 'PAID') {
      await this.prisma.wallet.update({
        where: { id: withdrawal.walletId },
        data: { pendingBalance: { decrement: Number(withdrawal.amount) } },
      });

      this.trackingGateway.emitWithdrawalStatusUpdate(withdrawal.wallet.userId, {
        status: 'PAID',
        amount: withdrawal.netAmount,
      });
    }

    return updated;
  }

  private calculateWithdrawalFee(amount: number): number {
    if (amount >= 1000) return 0;
    return 5;
  }
}
