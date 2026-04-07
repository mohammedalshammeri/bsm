import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';

export type NotifChannel = 'SMS' | 'WHATSAPP' | 'PUSH';

export interface SendParams {
  to: string;
  channel: NotifChannel;
  template?: string;
  body?: string;
  params?: Record<string, string>;
  deviceTokens?: string[];
  title?: string;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private readonly http: AxiosInstance;

  constructor(private config: ConfigService) {
    this.http = axios.create({
      baseURL: 'https://apis.unifonic.com/rest',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      timeout: 10000,
    });
  }

  async send(params: SendParams): Promise<void> {
    if (params.channel === 'SMS') {
      await this.sendSms(params.to, params.body ?? '');
    } else if (params.channel === 'WHATSAPP') {
      await this.sendWhatsApp(params.to, params.template ?? '', params.params);
    } else if (params.channel === 'PUSH') {
      await this.sendPush(params.deviceTokens ?? [], params.title ?? '', params.body ?? '');
    }
  }

  async sendSms(to: string, body: string): Promise<void> {
    try {
      await this.http.post('/SMS/messages', {
        AppSid: this.config.getOrThrow('UNIFONIC_APP_SID'),
        Recipient: to,
        Body: body,
        SenderID: this.config.get('UNIFONIC_SENDER_ID', 'BSM'),
      });
    } catch (err: any) {
      this.logger.error(`SMS send failed to ${to}: ${err.message}`);
    }
  }

  async sendWhatsApp(
    to: string,
    templateName: string,
    params?: Record<string, string>,
  ): Promise<void> {
    try {
      await this.http.post('/whatsapp/send', {
        appSid: this.config.getOrThrow('UNIFONIC_APP_SID'),
        recipient: to,
        contentType: 'template',
        body: {
          name: templateName,
          language: { code: 'ar' },
          components: params
            ? [
                {
                  type: 'body',
                  parameters: Object.values(params).map((v) => ({
                    type: 'text',
                    text: v,
                  })),
                },
              ]
            : [],
        },
      });
    } catch (err: any) {
      this.logger.error(`WhatsApp send failed to ${to}: ${err.message}`);
    }
  }

  async sendPush(
    deviceTokens: string[],
    title: string,
    body: string,
    data?: Record<string, string>,
  ): Promise<void> {
    if (!deviceTokens.length) return;
    try {
      await this.http.post('/push/notify', {
        appSid: this.config.getOrThrow('UNIFONIC_APP_SID'),
        deviceTokens,
        title,
        body,
        data,
      });
    } catch (err: any) {
      this.logger.error(`Push send failed: ${err.message}`);
    }
  }

  // Predefined notification templates
  async notifyOrderCreated(recipientPhone: string, orderNumber: string): Promise<void> {
    await this.send({
      to: recipientPhone,
      channel: 'WHATSAPP',
      template: 'order_created',
      params: { '1': orderNumber },
    });
  }

  async notifyOrderAssigned(recipientPhone: string, orderNumber: string, driverName: string): Promise<void> {
    await this.send({
      to: recipientPhone,
      channel: 'WHATSAPP',
      template: 'order_assigned',
      params: { '1': orderNumber, '2': driverName },
    });
  }

  async notifyOrderPickedUp(recipientPhone: string, orderNumber: string, trackingUrl: string): Promise<void> {
    await this.send({
      to: recipientPhone,
      channel: 'WHATSAPP',
      template: 'order_picked_up',
      params: { '1': orderNumber, '2': trackingUrl },
    });
  }

  async notifyOrderDelivered(recipientPhone: string, orderNumber: string): Promise<void> {
    await this.send({
      to: recipientPhone,
      channel: 'WHATSAPP',
      template: 'order_delivered',
      params: { '1': orderNumber },
    });
  }

  async notifyDriverNewOrder(driverPhone: string, orderNumber: string): Promise<void> {
    await this.send({
      to: driverPhone,
      channel: 'SMS',
      body: `BSM: طلب توصيل جديد #${orderNumber} - افتح التطبيق لقبوله`,
    });
  }

  async notifyOtp(phone: string, otp: string): Promise<void> {
    await this.send({
      to: phone,
      channel: 'SMS',
      body: `رمز التحقق الخاص بك: ${otp} - صالح لمدة 5 دقائق. BSM`,
    });
  }

  async notifyWithdrawalStatus(phone: string, status: string, amount?: string): Promise<void> {
    const msg =
      status === 'PAID'
        ? `BSM: تم تحويل مبلغ ${amount} ريال بنجاح`
        : `BSM: تم رفض طلب السحب`;
    await this.send({ to: phone, channel: 'SMS', body: msg });
  }
}
