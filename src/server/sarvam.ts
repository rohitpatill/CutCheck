import "server-only";
import { SarvamAIClient } from "sarvamai";
import { env } from "./env";

let client: SarvamAIClient | undefined;

export function sarvam(): SarvamAIClient {
  client ??= new SarvamAIClient({
    apiSubscriptionKey: env().SARVAM_API_KEY,
    timeoutInSeconds: 45,
    maxRetries: 2,
  });
  return client;
}
