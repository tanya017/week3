export type Stock = {
  symbol: string; // "TCS"
  name: string; // "Tata Consultancy"
  sector: string; // "IT"
  price: number; // 3875.20
  open: number; // 3850.00
  high: number; // 3900.50
  low: number; // 3840.00
  prevClose: number; // 3860.00
  change: number; // +15.20  (can be negative)
  changePercent: number; // +0.39   (can be negative)
  volume: number; // 1250000
};

// A message from the server is one of these two shapes
export type ServerMessage = {
  type: string; // "HELLO" or "STOCK_UPDATE"
  message?: string; // ? means optional — only in HELLO
  stock?: Stock; // ? means optional — only in STOCK_UPDATE
};
