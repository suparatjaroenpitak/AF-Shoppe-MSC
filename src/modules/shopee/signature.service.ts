import crypto from "crypto";

export interface ShopeeAuthHeaderResult {
  authorization: string;
  timestamp: number;
  signature: string;
}

/**
 * Implements official Shopee Affiliate Open API (Thailand) SHA256 request signing:
 * Factor = AppId + Timestamp + Payload + Secret
 * Header = Authorization: SHA256 Credential={AppId},Timestamp={Timestamp},Signature={Signature}
 */
export class ShopeeSignatureService {
  static buildFactor(
    appId: string,
    timestamp: number,
    payloadJson: string,
    secret: string
  ): string {
    return `${appId}${timestamp}${payloadJson}${secret}`;
  }

  static sign(
    appId: string,
    secret: string,
    payloadJson: string,
    timestampSeconds?: number
  ): ShopeeAuthHeaderResult {
    if (!appId || !secret) {
      throw new Error("Shopee Affiliate App ID and Secret are required for request signing");
    }

    const timestamp = timestampSeconds ?? Math.floor(Date.now() / 1000);
    const factor = this.buildFactor(appId, timestamp, payloadJson, secret);
    const signature = crypto
      .createHash("sha256")
      .update(factor, "utf8")
      .digest("hex");

    const authorization = `SHA256 Credential=${appId},Timestamp=${timestamp},Signature=${signature}`;

    return {
      authorization,
      timestamp,
      signature,
    };
  }
}
