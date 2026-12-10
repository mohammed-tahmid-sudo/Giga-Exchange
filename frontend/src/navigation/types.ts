export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  BackendSettings: undefined;
};

export type MainStackParamList = {
  Tabs: undefined;
  SendMoney: { recipient?: string; presetAmount?: string } | undefined;
  QRPay: { payload: string };
  MyQR: undefined;
  ChangePassword: undefined;
  DemoFund: undefined;
};

export type TabParamList = {
  Home: undefined;
  History: undefined;
  Scan: undefined;
  Profile: undefined;
};
