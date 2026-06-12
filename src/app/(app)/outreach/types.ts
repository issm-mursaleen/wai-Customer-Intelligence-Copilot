export interface Message {
  id: string;
  sender: string;
  content: string;
  sentAt: string;
}

export interface ConvCustomer {
  id: string;
  name: string;
  channel: string;
  segment: string;
  valueTier: string;
  purchaseProbability: number;
  churnRisk: number;
  upsellProduct: string | null;
  crossSellProduct: string | null;
  nextBestAction: string;
  estimatedOpportunity: number;
  profilePic?: string | null;
}

export interface Conversation {
  id: string;
  status: string;
  offer: string;
  createdAt: string;
  updatedAt: string;
  customer: ConvCustomer;
  messages: Message[];
  lastMessage: Message | null;
}
