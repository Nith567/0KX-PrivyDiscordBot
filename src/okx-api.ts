import axios from 'axios';

declare var process: any;

const OKX_API_BASE = 'https://www.okx.com/api/v5';

export interface TokenPrice {
  instId: string;
  last: string;
  lastSz: string;
  askPx: string;
  askSz: string;
  bidPx: string;
  bidSz: string;
  open24h: string;
  high24h: string;
  low24h: string;
  volCcy24h: string;
  vol24h: string;
  sodUtc0: string;
  sodUtc8: string;
  ts: string;
}

export interface SwapQuote {
  fromTokenAmount: string;
  toTokenAmount: string;
  fromToken: {
    tokenContractAddress: string;
    tokenSymbol: string;
    tokenName: string;
    decimals: number;
  };
  toToken: {
    tokenContractAddress: string;
    tokenSymbol: string;
    tokenName: string;
    decimals: number;
  };
  dexRouterList: Array<{
    router: string;
    routerPercent: string;
  }>;
  priceImpact: string;
  slippage: string;
}

export class OKXApi {
  private apiKey?: string;
  private secretKey?: string;
  private passphrase?: string;

  constructor(apiKey?: string, secretKey?: string, passphrase?: string) {
    this.apiKey = apiKey;
    this.secretKey = secretKey;
    this.passphrase = passphrase;
  }

  async getTokenPrice(symbol: string): Promise<TokenPrice | null> {
    try {
      const response = await axios.get(`${OKX_API_BASE}/market/ticker`, {
        params: {
          instId: symbol.toUpperCase()
        }
      });

      if (response.data.code === '0' && response.data.data.length > 0) {
        return response.data.data[0];
      }
      return null;
    } catch (error) {
      console.error('Error fetching token price:', error);
      return null;
    }
  }

  async getSwapQuote(
    chainId: string,
    fromTokenAddress: string,
    toTokenAddress: string,
    amount: string,
    slippage: string = '0.5'
  ): Promise<SwapQuote | null> {
    try {
      const response = await axios.get(`${OKX_API_BASE}/dex/aggregator/quote`, {
        params: {
          chainId,
          fromTokenAddress,
          toTokenAddress,
          amount,
          slippage
        }
      });

      if (response.data.code === '0') {
        return response.data.data[0];
      }
      return null;
    } catch (error) {
      console.error('Error fetching swap quote:', error);
      return null;
    }
  }

  async getSupportedTokens(chainId: string): Promise<any[] | null> {
    try {
      const response = await axios.get(`${OKX_API_BASE}/dex/aggregator/supported/tokens`, {
        params: {
          chainId
        }
      });

      if (response.data.code === '0') {
        return response.data.data;
      }
      return null;
    } catch (error) {
      console.error('Error fetching supported tokens:', error);
      return null;
    }
  }

  async getGasPrice(chainId: string): Promise<any | null> {
    try {
      const response = await axios.get(`${OKX_API_BASE}/dex/aggregator/gas-price`, {
        params: {
          chainId
        }
      });

      if (response.data.code === '0') {
        return response.data.data;
      }
      return null;
    } catch (error) {
      console.error('Error fetching gas price:', error);
      return null;
    }
  }

  async getMarketData(): Promise<any[] | null> {
    try {
      const response = await axios.get(`${OKX_API_BASE}/market/tickers`, {
        params: {
          instType: 'SPOT'
        }
      });

      if (response.data.code === '0') {
        return response.data.data.slice(0, 10); // Return top 10 for brevity
      }
      return null;
    } catch (error) {
      console.error('Error fetching market data:', error);
      return null;
    }
  }
}

export const okxApi = new OKXApi(
  process.env.OKX_API_KEY,
  process.env.OKX_SECRET_KEY,
  process.env.OKX_PASSPHRASE
);
