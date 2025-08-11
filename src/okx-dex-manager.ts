import axios from 'axios';
import { sendGetRequest } from './okx-dex-api.js';

declare var process: any;

// Base types
export interface OKXToken {
  decimals: string;
  tokenContractAddress: string;
  tokenLogoUrl: string;
  tokenName: string;
  tokenSymbol: string;
}

export interface FormattedToken {
  symbol: string;
  name: string;
  contractAddress: string;
  decimals: number;
  logoUrl: string;
}

export interface LiquiditySource {
  id: string;
  logo: string;
  name: string;
}

export interface SwapQuote {
  fromTokenAmount: string;
  toTokenAmount: string;
  estimateGasFee: string;
  routerAddress: string;
  data: string;
  value: string;
  estimateGas: string;
  minReceiveAmount: string;
}

export interface ApprovalData {
  dexContractAddress: string;
  amount: string;
  txData: string;
  tokenAddress?: string; // Optional token address for reference
}

/**
 * Base OKX DEX API Manager
 * Handles all OKX DEX operations with a clean interface
 */
export class OKXDexManager {
  protected chainId: number;
  protected supportedTokensCache: Map<number, FormattedToken[]> = new Map();
  protected liquiditySourcesCache: Map<number, LiquiditySource[]> = new Map();
  
  constructor(chainId: number = 1) {
    this.chainId = chainId;
  }

  /**
   * Set the chain ID for operations
   */
  setChainId(chainId: number): void {
    this.chainId = chainId;
  }

  /**
   * Get current chain ID
   */
  getChainId(): number {
    return this.chainId;
  }

  /**
   * Get all supported tokens for the current chain
   */
  async getSupportedTokens(): Promise<FormattedToken[]> {
    // Check cache first
    if (this.supportedTokensCache.has(this.chainId)) {
      return this.supportedTokensCache.get(this.chainId)!;
    }

    try {
      const requestPath = '/api/v5/dex/aggregator/all-tokens';
      const params = {
        chainIndex: this.chainId
      };

      const response = await sendGetRequest(requestPath, params);

      if (response.code !== "0") {
        throw new Error(`OKX API error: ${response.msg || 'Unknown error'}`);
      }

      const tokens: FormattedToken[] = response.data.map((token: OKXToken) => ({
        symbol: token.tokenSymbol,
        name: token.tokenName,
        contractAddress: token.tokenContractAddress,
        decimals: parseInt(token.decimals),
        logoUrl: token.tokenLogoUrl
      }));

      // Cache the result
      this.supportedTokensCache.set(this.chainId, tokens);
      return tokens;
    } catch (error) {
      throw new Error(`Failed to fetch supported tokens: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Find token by symbol (case-insensitive)
   * Automatically searches through supported tokens
   */
  async findTokenBySymbol(symbol: string): Promise<FormattedToken | null> {
    const tokens = await this.getSupportedTokens();
    const searchSymbol = symbol.toUpperCase();
    
    // First try exact match
    let token = tokens.find(t => t.symbol.toUpperCase() === searchSymbol);
    
    // If not found, try partial match (useful for tokens like USDC.e)
    if (!token) {
      token = tokens.find(t => t.symbol.toUpperCase().includes(searchSymbol) || searchSymbol.includes(t.symbol.toUpperCase()));
    }
    
    return token || null;
  }

  /**
   * Find token by contract address
   */
  async findTokenByAddress(address: string): Promise<FormattedToken | null> {
    const tokens = await this.getSupportedTokens();
    const searchAddress = address.toLowerCase();
    
    const token = tokens.find(t => t.contractAddress.toLowerCase() === searchAddress);
    return token || null;
  }

  /**
   * Get supported liquidity sources (DEXs) for the current chain
   */
  async getLiquiditySources(): Promise<LiquiditySource[]> {
    // Check cache first
    if (this.liquiditySourcesCache.has(this.chainId)) {
      return this.liquiditySourcesCache.get(this.chainId)!;
    }

    try {
      const requestPath = '/api/v5/dex/aggregator/get-liquidity';
      const params = {
        chainIndex: this.chainId
      };

      const response = await sendGetRequest(requestPath, params);

      if (response.code !== "0") {
        throw new Error(`OKX API error: ${response.msg || 'Unknown error'}`);
      }

      const sources: LiquiditySource[] = response.data;
      
      // Cache the result
      this.liquiditySourcesCache.set(this.chainId, sources);
      return sources;
    } catch (error) {
      throw new Error(`Failed to fetch liquidity sources: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Get swap quote with automatic token resolution
   */
  async getSwapQuote(
    fromTokenSymbolOrAddress: string,
    toTokenSymbolOrAddress: string,
    amount: string,
    userWalletAddress: string,
    slippage: string = '0.5',
    feePercent?: string,
    referrerWalletAddress?: string
  ): Promise<SwapQuote> {
    try {
      // Resolve tokens automatically
      const fromToken = await this.resolveToken(fromTokenSymbolOrAddress);
      const toToken = await this.resolveToken(toTokenSymbolOrAddress);

      if (!fromToken) {
        throw new Error(`Token "${fromTokenSymbolOrAddress}" not found or not supported on chain ${this.chainId}`);
      }
      if (!toToken) {
        throw new Error(`Token "${toTokenSymbolOrAddress}" not found or not supported on chain ${this.chainId}`);
      }

      // Calculate amount with proper decimals
      const amountWithDecimals = this.parseTokenAmount(amount, fromToken.decimals);

      const requestPath = '/api/v5/dex/aggregator/swap';
      const params: any = {
        chainIndex: this.chainId,
        amount: amountWithDecimals,
        toTokenAddress: toToken.contractAddress,
        fromTokenAddress: fromToken.contractAddress,
        slippage: slippage,
        userWalletAddress: userWalletAddress
      };

      // Add fee structure for revenue if provided
      if (referrerWalletAddress && feePercent) {
        params.fromTokenReferrerWalletAddress = referrerWalletAddress;
        params.feePercent = feePercent;
      }

      const response = await sendGetRequest(requestPath, params);

      if (response.code !== "0") {
        throw new Error(`OKX API error: ${response.msg || 'Unknown error'}`);
      }

      const data = response.data[0];
      return {
        fromTokenAmount: data.routerResult?.fromTokenAmount || amountWithDecimals,
        toTokenAmount: data.routerResult?.toTokenAmount || '0',
        estimateGasFee: data.tx?.estimateGasFee || '0',
        routerAddress: data.tx?.to || '',
        data: data.tx?.data || '',
        value: data.tx?.value || '0',
        estimateGas: data.tx?.estimateGas || '0',
        minReceiveAmount: data.tx?.minReceiveAmount || '0'
      };
    } catch (error) {
      throw new Error(`Failed to get swap quote: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Get approval transaction data for a specific spender (router)
   */
  async getApprovalTransaction(
    tokenSymbolOrAddress: string,
    approveAmount: string,
    spenderAddress?: string
  ): Promise<ApprovalData> {
    try {
      // Resolve token automatically
      const token = await this.resolveToken(tokenSymbolOrAddress);
      if (!token) {
        throw new Error(`Token "${tokenSymbolOrAddress}" not found or not supported on chain ${this.chainId}`);
      }

      // Use the amount as-is if it's already in raw format, or parse if it's decimal
      let amountWithDecimals: string;
      if (approveAmount.includes('.')) {
        // It's a decimal amount like "0.1"
        amountWithDecimals = this.parseTokenAmount(approveAmount, token.decimals);
      } else {
        // It's already raw amount like "100000"
        amountWithDecimals = approveAmount;
      }

      // If spender is provided, create approval for that specific address
      if (spenderAddress) {
        // Create ERC20 approve(address spender, uint256 amount) call
        // Function signature: approve(address,uint256) = 0x095ea7b3
        const approveMethodId = '0x095ea7b3';
        const spenderPadded = spenderAddress.toLowerCase().replace('0x', '').padStart(64, '0');
        const amountPadded = BigInt(amountWithDecimals).toString(16).padStart(64, '0');
        const txData = approveMethodId + spenderPadded + amountPadded;

        return {
          dexContractAddress: spenderAddress,
          amount: amountWithDecimals,
          txData: txData,
          tokenAddress: token.contractAddress
        };
      }

      // Fallback to OKX API if no specific spender
      const requestPath = '/api/v5/dex/aggregator/approve-transaction';
      const params = {
        chainIndex: this.chainId,
        tokenContractAddress: token.contractAddress,
        approveAmount: amountWithDecimals
      };

      const response = await sendGetRequest(requestPath, params);

      if (response.code !== "0") {
        throw new Error(`OKX API error: ${response.msg || 'Unknown error'}`);
      }

      const data = response.data[0];
      return {
        dexContractAddress: data.dexContractAddress,
        amount: amountWithDecimals,
        txData: data.data
      };
    } catch (error) {
      throw new Error(`Failed to get approval transaction: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Helper method to resolve token by symbol or address
   */
  private async resolveToken(symbolOrAddress: string): Promise<FormattedToken | null> {
    // Check if it looks like an address (0x...)
    if (symbolOrAddress.startsWith('0x') && symbolOrAddress.length === 42) {
      return await this.findTokenByAddress(symbolOrAddress);
    } else {
      return await this.findTokenBySymbol(symbolOrAddress);
    }
  }

  /**
   * Helper method to parse token amount with decimals
   */
  private parseTokenAmount(amount: string, decimals: number): string {
    const amountFloat = parseFloat(amount);
    const amountWithDecimals = BigInt(Math.floor(amountFloat * Math.pow(10, decimals)));
    return amountWithDecimals.toString();
  }

  /**
   * Format token amount for display
   */
  formatTokenAmount(amount: string, decimals: number): string {
    const amountBigInt = BigInt(amount);
    const divisor = BigInt(Math.pow(10, decimals));
    const wholePart = amountBigInt / divisor;
    const fractionalPart = amountBigInt % divisor;
    
    if (fractionalPart === BigInt(0)) {
      return wholePart.toString();
    }
    
    const fractionalStr = fractionalPart.toString().padStart(decimals, '0');
    const trimmedFractional = fractionalStr.replace(/0+$/, '');
    
    if (trimmedFractional === '') {
      return wholePart.toString();
    }
    
    return `${wholePart}.${trimmedFractional}`;
  }

  /**
   * Format liquidity sources for display
   */
  formatLiquiditySources(sources: LiquiditySource[]): string {
    const chainNames: { [key: number]: string } = {
      1: 'Ethereum',
      8453: 'Base',
      10: 'Optimism',
      196: 'xLayer',
      56: 'BSC',
      137: 'Polygon'
    };

    const chainName = chainNames[this.chainId] || `Chain ${this.chainId}`;
    
    let result = `🔄 **Supported DEX Liquidity Sources on ${chainName}** (${sources.length} sources)\n\n`;
    
    // Group by DEX family
    const dexGroups: { [key: string]: LiquiditySource[] } = {};
    
    sources.forEach(source => {
      const baseName = source.name.replace(/\s+V[0-9]+.*$/, '').replace(/\s+V2.*$/, '').replace(/\s+V3.*$/, '').replace(/\s+V4.*$/, '');
      if (!dexGroups[baseName]) {
        dexGroups[baseName] = [];
      }
      dexGroups[baseName].push(source);
    });

    // Sort groups by name
    const sortedGroups = Object.keys(dexGroups).sort();
    
    sortedGroups.forEach(groupName => {
      const group = dexGroups[groupName];
      result += `📊 **${groupName}**:\n`;
      
      group.forEach(source => {
        result += `  • ${source.name} \`(ID: ${source.id})\`\n`;
      });
      result += '\n';
    });

    result += `\n🎯 **Major DEX Types Available**:\n`;
    result += `• **AMM**: Uniswap, SushiSwap, PancakeSwap\n`;
    result += `• **Concentrated Liquidity**: Uniswap V3/V4, Kyber Elastic\n`;
    result += `• **Stable Swaps**: Curve, Aave V3\n`;
    result += `• **Layer 2 Native**: Aerodrome, BaseSwap (Base), Optimism DEXs\n`;
    result += `• **Cross-chain**: Synapse, Hop Protocol\n\n`;
    
    result += `💡 **Note**: OKX DEX aggregator automatically routes through these sources for best prices and lowest slippage.`;
    
    return result;
  }

  /**
   * Clear all caches (useful for testing or when data might be stale)
   */
  clearCache(): void {
    this.supportedTokensCache.clear();
    this.liquiditySourcesCache.clear();
  }

  /**
   * Get basic info about current configuration
   */
  getInfo(): { chainId: number; tokensCached: boolean; liquidityCached: boolean } {
    return {
      chainId: this.chainId,
      tokensCached: this.supportedTokensCache.has(this.chainId),
      liquidityCached: this.liquiditySourcesCache.has(this.chainId)
    };
  }
}

/**
 * Extended OKX DEX Manager with Privy integration
 */
export class PrivyOKXDexManager extends OKXDexManager {
  private privyWalletId: string;

  constructor(chainId: number = 1, privyWalletId: string) {
    super(chainId);
    this.privyWalletId = privyWalletId;
  }

  /**
   * Set Privy wallet ID
   */
  setPrivyWalletId(walletId: string): void {
    this.privyWalletId = walletId;
  }

  /**
   * Get Privy wallet ID
   */
  getPrivyWalletId(): string {
    return this.privyWalletId;
  }

  /**
   * Execute swap using Privy wallet
   * This will be integrated with the Privy wallet manager
   */
  async executeSwap(
    fromTokenSymbolOrAddress: string,
    toTokenSymbolOrAddress: string,
    amount: string,
    userWalletAddress: string,
    slippage: string = '0.5'
  ): Promise<{
    success: boolean;
    txHash?: string;
    error?: string;
    quote?: SwapQuote;
  }> {
    try {
      // Get swap quote
      const quote = await this.getSwapQuote(
        fromTokenSymbolOrAddress,
        toTokenSymbolOrAddress,
        amount,
        userWalletAddress,
        slippage
      );

      // Here you would integrate with Privy wallet manager to execute
      // For now, return the quote
      return {
        success: true,
        quote: quote
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error)
      };
    }
  }

  /**
   * Decode transaction data to understand what the transaction will do
   * Useful for debugging and showing users what they're about to execute
   */
  async decodeTransactionData(txData: string): Promise<{
    functionName?: string;
    args?: readonly any[];
    decoded: boolean;
    error?: string;
  }> {
    try {
      // Dynamic import of viem for ESM compatibility
      const { decodeFunctionData, parseAbi } = await import('viem');

      // Common ERC20 and DEX router functions
      const commonAbi = parseAbi([
        'function approve(address spender, uint256 amount)',
        'function transfer(address to, uint256 amount)',
        'function transferFrom(address from, address to, uint256 amount)',
        'function swapExactTokensForTokens(uint256 amountIn, uint256 amountOutMin, address[] calldata path, address to, uint256 deadline)',
        'function swapTokensForExactTokens(uint256 amountOut, uint256 amountInMax, address[] calldata path, address to, uint256 deadline)',
        'function swapExactETHForTokens(uint256 amountOutMin, address[] calldata path, address to, uint256 deadline)',
        'function swapTokensForExactETH(uint256 amountOut, uint256 amountInMax, address[] calldata path, address to, uint256 deadline)',
        'function swapExactTokensForETH(uint256 amountIn, uint256 amountOutMin, address[] calldata path, address to, uint256 deadline)',
        'function swapETHForExactTokens(uint256 amountOut, address[] calldata path, address to, uint256 deadline)'
      ]);

      const decoded = decodeFunctionData({
        abi: commonAbi,
        data: txData as `0x${string}`
      });

      return {
        functionName: decoded.functionName,
        args: decoded.args,
        decoded: true
      };
    } catch (error) {
      return {
        decoded: false,
        error: error instanceof Error ? error.message : 'Failed to decode transaction data'
      };
    }
  }

  /**
   * Get human-readable description of a transaction
   */
  async getTransactionDescription(txData: string, value?: string): Promise<string> {
    const decoded = await this.decodeTransactionData(txData);
    
    if (!decoded.decoded || !decoded.functionName) {
      return `🔍 Unknown transaction (${txData.substring(0, 10)}...)`;
    }

    const functionName = decoded.functionName;
    const args = decoded.args || [];

    switch (functionName) {
      case 'approve':
        const spender = args[0] as string;
        const amount = args[1] as bigint;
        return `✅ Approve ${this.formatTokenAmount(amount.toString(), 18)} tokens to ${spender.substring(0, 8)}...`;
      
      case 'transfer':
        const to = args[0] as string;
        const transferAmount = args[1] as bigint;
        return `📤 Transfer ${this.formatTokenAmount(transferAmount.toString(), 18)} tokens to ${to.substring(0, 8)}...`;
      
      case 'swapExactTokensForTokens':
        const amountIn = args[0] as bigint;
        const amountOutMin = args[1] as bigint;
        const path = args[2] as string[];
        return `🔄 Swap ${this.formatTokenAmount(amountIn.toString(), 18)} tokens (min ${this.formatTokenAmount(amountOutMin.toString(), 18)} out)`;
      
      case 'swapExactETHForTokens':
        const ethValue = value || '0';
        const minOut = args[0] as bigint;
        return `🔄 Swap ${this.formatTokenAmount(ethValue, 18)} ETH for tokens (min ${this.formatTokenAmount(minOut.toString(), 18)} out)`;
      
      default:
        return `🔧 ${functionName}(${args.length} args)`;
    }
  }
}

// Export Base chain manager as the primary instance
export const baseDexManager = new OKXDexManager(8453);

// Keep Ethereum for backwards compatibility (but focus on Base)
export const ethereumDexManager = new OKXDexManager(1);

// Default manager is now Base chain
export let defaultDexManager = baseDexManager;

/**
 * Set the default chain for operations (Base chain focused)
 */
export function setDefaultChain(chainId: number): void {
  if (chainId === 8453 || chainId === 1) {
    defaultDexManager.setChainId(chainId);
  } else {
    console.warn('⚠️ Only Base (8453) and Ethereum (1) chains are supported');
  }
}

/**
 * Get manager for specific chain (Base chain focused)
 */
export function getDexManagerForChain(chainId: number): OKXDexManager {
  if (chainId === 8453) {
    return baseDexManager;
  } else if (chainId === 1) {
    return ethereumDexManager;
  } else {
    console.warn('⚠️ Only Base (8453) and Ethereum (1) chains are supported. Defaulting to Base.');
    return baseDexManager;
  }
}
