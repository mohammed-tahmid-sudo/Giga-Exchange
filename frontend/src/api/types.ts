export interface User {
  id: string;
  phone_number: string;
  balance_cents: number;
  created_at: string;
}

export interface Wallet {
  user_id: string;
  balance_cents: number;
  created_at: string;
  updated_at: string;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  token: string;
  expires_at: string;
  user: User;
  wallet: Wallet;
}

export interface RegisterResponse {
  success: boolean;
  message: string;
  user: User;
  wallet: Wallet;
}

export interface ProfileResponse {
  success: boolean;
  message: string;
  user: User;
  wallet: Wallet;
}

export interface WalletResponse {
  success: boolean;
  message: string;
  data: Wallet;
}

export interface Transaction {
  id: string;
  direction: 'sent' | 'received';
  sender: { id: string };
  receiver: { id: string };
  amount_cents: number;
  amount: string;
  status: string;
  description: string;
  created_at: string;
}

export interface TransactionsResponse {
  success: boolean;
  message: string;
  data: Transaction[];
  count: number;
}

export interface TransactionResult {
  id: string;
  sender_user_id: string;
  receiver_user_id: string;
  amount_cents: number;
  amount: string;
  status: string;
  description: string;
  created_at: string;
}

export interface TransferResponse {
  success: boolean;
  message: string;
  transaction: TransactionResult;
}

export interface QrData {
  payload: string;
  qr_data_url: string;
}

export interface QrMeResponse {
  success: boolean;
  message: string;
  data: QrData;
}

export interface HealthResponse {
  status: string;
  service: string;
}
