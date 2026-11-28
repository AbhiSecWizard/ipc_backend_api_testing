
interface WhatsAppSendOptions {
  payload: Record<string, unknown>;
}

export class WhatsAppClient {
  private static get apiUrl(): string {
    return process.env.AISENSY_API_URL ?? "";
  }

  private static get apiKey(): string {
    return process.env.AISENSY_API_KEY ?? "";
  }

  static isConfigured(): boolean {
    return Boolean(this.apiUrl && this.apiKey);
  }

  static async send(options: WhatsAppSendOptions): Promise<unknown> {
    if (!this.isConfigured()) {
      throw new Error("AiSensy is not configured");
    }

    const response = await fetch(this.apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "X-API-Key": this.apiKey
      },
      body: JSON.stringify(options.payload),
      signal: AbortSignal.timeout(15000)
    });

    const responseText = await response.text();

    if (!response.ok) {
      throw new Error(
        `WhatsApp provider error (${response.status}): ${responseText}`
      );
    }

    if (!responseText) return { success: true };

    try {
      return JSON.parse(responseText) as unknown;
    } catch {
      return { response: responseText };
    }
  }
}
