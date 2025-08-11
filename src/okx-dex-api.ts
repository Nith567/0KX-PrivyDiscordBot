import * as https from 'https';
import * as crypto from 'crypto';
import * as querystring from 'querystring';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

declare var process: any;

const api_config = {
  api_key: process.env.OKX_API_KEY || '',
  secret_key: process.env.OKX_SECRET_KEY || '',
  passphrase: process.env.OKX_PASSPHRASE || '',
};

// Validate that all required environment variables are set
if (!api_config.api_key || !api_config.secret_key || !api_config.passphrase) {
  console.warn('Missing OKX API credentials. Some features may not work.');
}

function preHash(timestamp: string, method: string, request_path: string, params?: any): string {
  let query_string = '';
  if (method === 'GET' && params) {
    query_string = '?' + querystring.stringify(params);
  }
  if (method === 'POST' && params) {
    query_string = JSON.stringify(params);
  }
  return timestamp + method + request_path + query_string;
}

function sign(message: string, secret_key: string): string {
  const hmac = crypto.createHmac('sha256', secret_key);
  hmac.update(message);
  return hmac.digest('base64');
}

export function createSignature(method: string, request_path: string, params?: any): { signature: string; timestamp: string } {
  const timestamp = new Date().toISOString().slice(0, -5) + 'Z';
  const message = preHash(timestamp, method, request_path, params);
  const signature = sign(message, api_config.secret_key);
  return { signature, timestamp };
}

export function sendGetRequest(request_path: string, params?: any): Promise<any> {
  return new Promise((resolve, reject) => {
    const { signature, timestamp } = createSignature('GET', request_path, params);

    const headers = {
      'OK-ACCESS-KEY': api_config.api_key,
      'OK-ACCESS-SIGN': signature,
      'OK-ACCESS-TIMESTAMP': timestamp,
      'OK-ACCESS-PASSPHRASE': api_config.passphrase,
      'Content-Type': 'application/json'
    };

    const options = {
      hostname: 'www.okx.com',
      path: request_path + (params ? `?${querystring.stringify(params)}` : ''),
      method: 'GET',
      headers: headers
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          const parsedData = JSON.parse(data);
          resolve(parsedData);
        } catch (error) {
          reject(new Error(`Failed to parse response: ${error}`));
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.end();
  });
}

export function sendPostRequest(request_path: string, params?: any): Promise<any> {
  return new Promise((resolve, reject) => {
    const { signature, timestamp } = createSignature('POST', request_path, params);

    const postData = params ? JSON.stringify(params) : '';

    const headers = {
      'OK-ACCESS-KEY': api_config.api_key,
      'OK-ACCESS-SIGN': signature,
      'OK-ACCESS-TIMESTAMP': timestamp,
      'OK-ACCESS-PASSPHRASE': api_config.passphrase,
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData)
    };

    const options = {
      hostname: 'www.okx.com',
      path: request_path,
      method: 'POST',
      headers: headers
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          const parsedData = JSON.parse(data);
          resolve(parsedData);
        } catch (error) {
          reject(new Error(`Failed to parse response: ${error}`));
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    if (postData) {
      req.write(postData);
    }
    req.end();
  });
}

// Enhanced OKX DEX API class
export class OKXDexAPI {
  
  /**
   * Get swap quote with transaction data
   */
  async getSwapTransaction(
    chainId: string,
    fromTokenAddress: string,
    toTokenAddress: string,
    amount: string,
    userAddress: string,
    slippage: string = '0.5'
  ): Promise<any> {
    try {
      const params = {
        chainId,
        fromTokenAddress,
        toTokenAddress,
        amount,
        userAddress,
        slippage
      };

      const response = await sendGetRequest('/api/v5/dex/aggregator/swap', params);
      
      if (response.code === '0' && response.data.length > 0) {
        return response.data[0];
      }
      return null;
    } catch (error) {
      console.error('Error getting swap transaction:', error);
      return null;
    }
  }

  /**
   * Get token allowance for DEX router
   */
  async getTokenAllowance(
    chainId: string,
    tokenAddress: string,
    userAddress: string,
    approveAddress: string
  ): Promise<any> {
    try {
      const params = {
        chainId,
        tokenAddress,
        userAddress,
        approveAddress
      };

      const response = await sendGetRequest('/api/v5/dex/aggregator/allowance', params);
      
      if (response.code === '0') {
        return response.data[0];
      }
      return null;
    } catch (error) {
      console.error('Error getting token allowance:', error);
      return null;
    }
  }

  /**
   * Get approve transaction data
   */
  async getApproveTransaction(
    chainId: string,
    tokenAddress: string,
    approveAddress: string,
    amount?: string
  ): Promise<any> {
    try {
      const params = {
        chainId,
        tokenAddress,
        approveAddress,
        ...(amount && { amount })
      };

      const response = await sendGetRequest('/api/v5/dex/aggregator/approve-transaction', params);
      
      if (response.code === '0') {
        return response.data[0];
      }
      return null;
    } catch (error) {
      console.error('Error getting approve transaction:', error);
      return null;
    }
  }
}

export const okxDexAPI = new OKXDexAPI();

// Export the API config for access to keys if needed
export { api_config };
