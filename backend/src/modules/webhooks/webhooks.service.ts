import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import axios from 'axios';
import * as crypto from 'crypto';

export type WebhookEvent =
  | 'order.created'
  | 'order.assigned'
  | 'order.picked_up'
  | 'order.delivered'
  | 'order.failed'
  | 'order.cancelled'
  | 'order.return_requested';

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);
  private readonly MAX_RETRIES = 3;
  private readonly TIMEOUT_MS = 5000;

  constructor(private prisma: PrismaService) {}

  async dispatch(
    merchantId: string,
    event: WebhookEvent,
    payload: Record<string, unknown>,
  ): Promise<void> {
    const merchant = await this.prisma.merchant.findUnique({
      where: { id: merchantId },
      select: { webhookUrl: true, webhookSecret: true },
    });

    if (!merchant?.webhookUrl) return;

    const body = JSON.stringify({ event, data: payload, timestamp: new Date().toISOString() });
    const signature = this.sign(body, merchant.webhookSecret ?? '');

    let attempt = 0;
    let lastStatus: number | null = null;
    let lastError: string | null = null;
    let success = false;

    while (attempt < this.MAX_RETRIES) {
      attempt++;
      try {
        const response = await axios.post(merchant.webhookUrl, body, {
          headers: {
            'Content-Type': 'application/json',
            'X-BSM-Signature': signature,
            'X-BSM-Event': event,
          },
          timeout: this.TIMEOUT_MS,
        });

        lastStatus = response.status;
        if (response.status >= 200 && response.status < 300) {
          success = true;
          break;
        }
      } catch (err: any) {
        lastStatus = err.response?.status ?? null;
        lastError = err.message;
        this.logger.warn(`Webhook attempt ${attempt} failed for merchant ${merchantId}: ${err.message}`);

        if (attempt < this.MAX_RETRIES) {
          await this.delay(attempt * 1000);
        }
      }
    }

    await this.prisma.webhookLog.create({
      data: {
        merchantId,
        event,
        payload: payload as any,
        statusCode: lastStatus,
        success,
        attempts: attempt,
        errorMessage: lastError,
      },
    });
  }

  private sign(body: string, secret: string): string {
    return crypto.createHmac('sha256', secret).update(body).digest('hex');
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
