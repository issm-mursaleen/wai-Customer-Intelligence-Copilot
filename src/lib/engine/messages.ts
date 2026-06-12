import type { Customer } from "@prisma/client";

export function buildChurnRationale(c: Customer, churnRisk: number, aScore: number): string {
  const parts: string[] = [];
  if (aScore <= 20) parts.push("prolonged inactivity (no recent transactions)");
  else if (aScore <= 45) parts.push("reduced recent activity");
  if (c.complaintCount >= 3) parts.push(`${c.complaintCount} complaints on record`);
  else if (c.complaintCount >= 1) parts.push("at least one recent complaint");
  const products = JSON.parse(c.productsHeld || "[]") as string[];
  if (products.length <= 1) parts.push("low product attachment");
  if (c.tenureMonths < 12) parts.push("short relationship tenure");

  if (parts.length === 0) return "Standard monitoring — no critical risk indicators at this time.";
  return `Elevated churn risk (${Math.round(churnRisk)}%) driven by ${parts.join(", ")}.`;
}

export function buildOutreachMessage(
  customerName: string,
  agentName: string,
  product: string,
  rationale: string,
  channel: string
): string {
  const firstName = customerName.split(" ")[0];
  return `Hi ${firstName},

I hope you're doing well. My name is ${agentName} from wAI Financial Services.

We've reviewed your account and believe you may benefit from our ${product} offering.

${rationale}

I'd love to schedule a quick call to walk you through the details and answer any questions. Please let me know a time that works for you, or simply reply to this message.

Best regards,
${agentName}
wAI Financial Services`;
}

export function buildSimulatedReply(customerName: string, product: string): string {
  const firstName = customerName.split(" ")[0];
  const responses = [
    `Hi, thanks for reaching out! I'm interested in learning more about the ${product}. Can we schedule a call this week?`,
    `Thanks ${firstName.length > 0 ? "" : "for the message"}! The ${product} sounds interesting. What are the main benefits?`,
    `Hello, yes I'd like to hear more about the ${product}. What do I need to qualify?`,
    `Thanks for getting in touch. I've been thinking about this actually. What's the next step?`,
  ];
  return responses[Math.abs(customerName.charCodeAt(0) - 65) % responses.length];
}
