import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { baseDexManager } from "../okx-dex-manager.js";
import { walletManagerMongo } from "../wallet-manager-mongo.js";
import { databaseManager } from "../database-manager.js";
import { userMappingManager } from "../user-mapping-manager.js";
import { privyWalletManager } from "../privy-wallet-manager.js";

export const swapCommand = new SlashCommandBuilder()
  .setName("swap")
  .setDescription("Execute a token swap on Base chain using OKX DEX (Base chain only)")
  .addStringOption((option) =>
    option
      .setName("swap")
      .setDescription("Swap format: '24 degen to usdc' or '0.1 eth to degen' (Base chain only)")
      .setRequired(true)
  )
  .addStringOption((option) =>
    option
      .setName("slippage")
      .setDescription("Slippage tolerance % (default: 0.5)")
      .setRequired(false)
  );

export async function executeSwap(interaction: ChatInputCommandInteraction) {
  try {
    await interaction.deferReply();

    const swapText = interaction.options.getString("swap", true).toLowerCase();
    const slippage = interaction.options.getString("slippage") || "0.5";
    const discordId = interaction.user.id; // Get Discord user ID automatically

    // Parse swap format: "24 degen to usdc"
    const swapMatch = swapText.match(/^([\d.]+)\s+(\w+)\s+to\s+(\w+)$/);
    if (!swapMatch) {
      await interaction.editReply({
        content: "❌ Invalid format! Use: `24 degen to usdc` or `0.1 eth to degen`"
      });
      return;
    }

    const [, amount, fromToken, toToken] = swapMatch;

    // Look up user's wallet - check both Privy and legacy wallets
    let userWalletAddress = null;
    let walletType = null;
    
    // First check for Privy wallet (preferred)
    const privyMapping = await userMappingManager.getMapping(discordId);
    if (privyMapping) {
      userWalletAddress = privyMapping.walletAddress;
      walletType = 'privy';
      console.log(`🔍 Found Privy wallet for Discord ID ${discordId}: ${userWalletAddress}`);
    } else {
      // Check for legacy wallet in MongoDB
      const legacyWallet = await databaseManager.getLegacyWallet(discordId);
      if (legacyWallet) {
        userWalletAddress = legacyWallet.address;
        walletType = 'legacy';
        console.log(`🔍 Found legacy wallet for Discord ID ${discordId}: ${userWalletAddress}`);
      }
    }
    
    if (!userWalletAddress) {
      await interaction.editReply({
        content: "❌ **No wallet found!** Please create a wallet first:\n" +
                 "• `/privywallet create` - Create a Privy wallet (recommended)\n" +
                 "• `/wallet create` - Create a legacy wallet\n\n" +
                 "After creating, you can swap with: `/swap 24 degen to usdc`"
      });
      return;
    }

    // Check if tokens are supported
    const supportedTokens = await baseDexManager.getSupportedTokens();
    const fromTokenInfo = supportedTokens.find(t => 
      t.symbol.toLowerCase() === fromToken.toLowerCase()
    );
    const toTokenInfo = supportedTokens.find(t => 
      t.symbol.toLowerCase() === toToken.toLowerCase()
    );

    if (!fromTokenInfo || !toTokenInfo) {
      const unsupportedTokens = [];
      if (!fromTokenInfo) unsupportedTokens.push(fromToken.toUpperCase());
      if (!toTokenInfo) unsupportedTokens.push(toToken.toUpperCase());
      
      await interaction.editReply({
        content: `❌ Unsupported token(s): ${unsupportedTokens.join(', ')}\n` +
                 `Use \`/supported-tokens\` to see available tokens.`
      });
      return;
    }

    // Get swap quote
    const swapQuote = await baseDexManager.getSwapQuote(
      fromTokenInfo.symbol,
      toTokenInfo.symbol,
      amount,
      userWalletAddress, // Use the found wallet address
      slippage
    );

    if (!swapQuote) {
      await interaction.editReply({
        content: "❌ Failed to get swap quote. Please try again."
      });
      return;
    }

    // Calculate amounts for display
    const fromAmount = baseDexManager.formatTokenAmount(swapQuote.fromTokenAmount, fromTokenInfo.decimals);
    const toAmount = baseDexManager.formatTokenAmount(swapQuote.toTokenAmount, toTokenInfo.decimals);

    // Execute the swap
    let approvalTxHash = null;
    
    // If not ETH, need approval first
    if (fromTokenInfo.symbol.toLowerCase() !== 'eth') {
      const approvalAmount = (parseFloat(amount) * 1.1).toString(); // 10% buffer
      const approvalWithDecimals = (parseFloat(approvalAmount) * Math.pow(10, fromTokenInfo.decimals)).toString();
      
      const approvalData = await baseDexManager.getApprovalTransaction(
        fromTokenInfo.contractAddress,
        approvalWithDecimals
      );

      const approvalTxData = {
        to: fromTokenInfo.contractAddress,
        value: '0',
        data: approvalData.txData,
        gasLimit: '100000'
      };

      let approvalResult = null;
      
      if (walletType === 'privy' && privyMapping) {
        // Use Privy wallet for transaction
        approvalResult = await privyWalletManager.sendTransaction(
          privyMapping.privyWalletId,
          approvalTxData,
          '8453' // Base chain ID
        );
      } else {
        // Use legacy wallet for transaction
        approvalResult = await walletManagerMongo.sendTransaction(
          discordId,
          approvalTxData
        );
      }

      if (approvalResult) {
        // Handle different return types
        if (typeof approvalResult === 'string') {
          approvalTxHash = approvalResult; // Legacy wallet returns string hash
        } else if (approvalResult.data?.hash) {
          approvalTxHash = approvalResult.data.hash; // Privy wallet returns object
        }
        
        if (approvalTxHash) {
          // Wait for approval
          await new Promise(resolve => setTimeout(resolve, 3000));
        }
      }
    }

    // Execute swap
    const swapTxData = {
      to: swapQuote.routerAddress,
      value: swapQuote.value || '0',
      data: swapQuote.data,
      gasLimit: '500000'
    };

    let swapResult = null;
    
    if (walletType === 'privy' && privyMapping) {
      // Use Privy wallet for swap
      swapResult = await privyWalletManager.sendTransaction(
        privyMapping.privyWalletId,
        swapTxData,
        '8453' // Base chain ID
      );
    } else {
      // Use legacy wallet for swap
      swapResult = await walletManagerMongo.sendTransaction(
        discordId,
        swapTxData
      );
    }

    // Handle different return types for swap result
    let swapTxHash = null;
    if (swapResult) {
      if (typeof swapResult === 'string') {
        swapTxHash = swapResult; // Legacy wallet returns string hash
      } else if (swapResult.data?.hash) {
        swapTxHash = swapResult.data.hash; // Privy wallet returns object
      }
    }

    if (!swapTxHash) {
      await interaction.editReply({
        content: "❌ Swap transaction failed. Please try again."
      });
      return;
    }

    // Create success embed
    const embed = new EmbedBuilder()
      .setTitle("🎉 Swap Executed Successfully!")
      .setColor(0x00ff00)
      .addFields(
        { name: "📤 Sent", value: `${fromAmount} ${fromTokenInfo.symbol.toUpperCase()}`, inline: true },
        { name: "📥 Received", value: `~${toAmount} ${toTokenInfo.symbol.toUpperCase()}`, inline: true },
        { name: "🏦 DEX", value: "OKX Aggregator", inline: true },
        { name: "🧾 Swap Transaction", value: `[${swapTxHash.substring(0, 10)}...](https://basescan.org/tx/${swapTxHash})`, inline: false },
        { name: "💼 Wallet Type", value: walletType === 'privy' ? 'Privy Wallet' : 'Legacy Wallet', inline: true }
      )
      .setFooter({ text: "✨ Powered by OKX DEX on Base" })
      .setTimestamp();

    if (approvalTxHash) {
      embed.addFields({
        name: "🔐 Approval Transaction",
        value: `[${approvalTxHash.substring(0, 10)}...](https://basescan.org/tx/${approvalTxHash})`,
        inline: false
      });
    }

    await interaction.editReply({ embeds: [embed] });

  } catch (error) {
    console.error("Swap error:", error);
    await interaction.editReply({
      content: `❌ Swap failed: ${error instanceof Error ? error.message : 'Unknown error'}`
    });
  }
}
