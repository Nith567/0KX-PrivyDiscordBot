import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  Client,
  Events,
  GatewayIntentBits,
  REST,
  Routes,
  EmbedBuilder,
} from "discord.js";
import * as dotenv from "dotenv";
import { okxApi } from "./okx-api.js";
import { walletManagerMongo } from "./wallet-manager-mongo.js";
import { databaseManager } from "./database-manager.js";
import { priceCommand, gasCommand, marketCommand, walletCommand, 
         tokensData, tokensExecute, 
         liquidityData, liquidityExecute,
         swapCommand, executeSwap,
         supportedTokensCommand, executeSupportedTokens,
         liquiditySourcesCommand, executeLiquiditySources,
         whaleRolesCommand, executeWhaleRoles } from "./commands/index.js";

declare var process: any;

dotenv.config();

const CLIENT_TOKEN = process.env.CLIENT_TOKEN;
const APPLICATION_ID = process.env.APPLICATION_ID;

if (!CLIENT_TOKEN) {
  throw new Error("No CLIENT_TOKEN provided.");
}

if (!APPLICATION_ID) {
  throw new Error("No APPLICATION_ID provided.");
}

// Create a new client instance
const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once(Events.ClientReady, async (discord) => {
  try {
    console.log(`🧠 Client ready!`);

    // Construct and prepare an instance of the REST module
    const rest = new REST().setToken(CLIENT_TOKEN);

    // The put method is used to fully refresh all commands in the guild with the current set
    await rest.put(Routes.applicationCommands(APPLICATION_ID), {
      body: [
        priceCommand, 
        gasCommand, 
        marketCommand, 
        walletCommand, 
        tokensData, 
        liquidityData,
        swapCommand,
        supportedTokensCommand,
        liquiditySourcesCommand
      ],
    });

    client.on(Events.InteractionCreate, async (interaction) => {
      if (!interaction.isChatInputCommand()) {
        console.log(`❌ Interaction is not a command.`);
        return;
      }

      const { commandName } = interaction;

      try {
        if (commandName === 'price') {
          const symbol = interaction.options.getString('symbol', true);
          await interaction.reply(`📊 **Getting price for ${symbol}**\n\nFetching data from OKX...`);

          const priceData = await okxApi.getTokenPrice(symbol);
          
          if (!priceData) {
            await interaction.editReply(`❌ Could not find price data for ${symbol}. Please check the symbol format (e.g., BTC-USDT)`);
            return;
          }

          const embed = new EmbedBuilder()
            .setColor(0x0099FF)
            .setTitle(`💰 ${priceData.instId} Price`)
            .addFields(
              { name: 'Last Price', value: `$${parseFloat(priceData.last).toLocaleString()}`, inline: true },
              { name: '24h Change', value: `${(((parseFloat(priceData.last) - parseFloat(priceData.open24h)) / parseFloat(priceData.open24h)) * 100).toFixed(2)}%`, inline: true },
              { name: '24h High', value: `$${parseFloat(priceData.high24h).toLocaleString()}`, inline: true },
              { name: '24h Low', value: `$${parseFloat(priceData.low24h).toLocaleString()}`, inline: true },
              { name: '24h Volume', value: `${parseFloat(priceData.vol24h).toLocaleString()}`, inline: true },
              { name: 'Bid/Ask', value: `$${parseFloat(priceData.bidPx).toLocaleString()} / $${parseFloat(priceData.askPx).toLocaleString()}`, inline: true }
            )
            .setTimestamp();

          await interaction.editReply({ content: '', embeds: [embed] });

        } else if (commandName === 'swap') {
          // New swap command with natural language format
          await executeSwap(interaction);

        } else if (commandName === 'gas') {
          const chainId = interaction.options.getString('chain') || '1';
          const chainName = chainId === '1' ? 'Ethereum' : chainId === '56' ? 'BSC' : chainId === '137' ? 'Polygon' : `Chain ${chainId}`;

          await interaction.reply(`⛽ **Getting gas prices for ${chainName}**\n\nFetching data from OKX...`);

          const gasData = await okxApi.getGasPrice(chainId);
          
          if (!gasData) {
            await interaction.editReply(`❌ Could not get gas price data for chain ${chainId}.`);
            return;
          }

          const embed = new EmbedBuilder()
            .setColor(0xFF9900)
            .setTitle(`⛽ Gas Prices - ${chainName}`)
            .addFields(
              { name: 'Slow', value: `${gasData.slow || 'N/A'} gwei`, inline: true },
              { name: 'Standard', value: `${gasData.standard || 'N/A'} gwei`, inline: true },
              { name: 'Fast', value: `${gasData.fast || 'N/A'} gwei`, inline: true }
            )
            .setTimestamp();

          await interaction.editReply({ content: '', embeds: [embed] });

        } else if (commandName === 'market') {
          await interaction.reply(`📈 **Getting market overview**\n\nFetching top trading pairs from OKX...`);

          const marketData = await okxApi.getMarketData();
          
          if (!marketData || marketData.length === 0) {
            await interaction.editReply(`❌ Could not fetch market data.`);
            return;
          }

          const embed = new EmbedBuilder()
            .setColor(0xFF6600)
            .setTitle(`📈 Market Overview - Top Trading Pairs`)
            .setTimestamp();

          marketData.slice(0, 10).forEach((ticker, index) => {
            const change24h = (((parseFloat(ticker.last) - parseFloat(ticker.open24h)) / parseFloat(ticker.open24h)) * 100).toFixed(2);
            embed.addFields({
              name: `${index + 1}. ${ticker.instId}`,
              value: `Price: $${parseFloat(ticker.last).toLocaleString()}\n24h: ${change24h}%\nVolume: ${parseFloat(ticker.vol24h).toLocaleString()}`,
              inline: true
            });
          });

          await interaction.editReply({ content: '', embeds: [embed] });

        } else if (commandName === 'wallet') {
          const subcommand = interaction.options.getSubcommand();
          const userId = interaction.user.id;

          if (subcommand === 'create') {
            try {
              // Check MongoDB first for existing wallet
              const existingWallet = await databaseManager.getLegacyWallet(userId);
              if (existingWallet) {
                await interaction.reply(`⚠️ You already have a wallet! Your address is: \`${existingWallet.address}\``);
                return;
              }

              await interaction.reply('🔐 Creating your wallet...');
              const wallet = await walletManagerMongo.createWallet(userId);
              
              const embed = new EmbedBuilder()
                .setColor(0x00FF00)
                .setTitle('🎉 Wallet Created Successfully!')
                .addFields(
                  { name: 'Address', value: `\`${wallet.address}\``, inline: false },
                  { name: '⚠️ Important', value: 'Your private key is encrypted and stored securely in MongoDB. Never share your wallet details!', inline: false },
                  { name: '🗄️ Storage', value: 'Your wallet is now stored in MongoDB and linked to your Discord ID.', inline: false }
                )
                .setTimestamp();

              await interaction.editReply({ content: '', embeds: [embed] });

            } catch (error) {
              console.error('Error creating wallet:', error);
              await interaction.editReply('❌ Error creating wallet. Please try again.');
            }

          } else if (subcommand === 'balance') {
            const wallet = await databaseManager.getLegacyWallet(userId);
            if (!wallet) {
              await interaction.reply('❌ You don\'t have a wallet yet. Use `/wallet create` first.');
              return;
            }

            await interaction.reply('💰 Checking your balance...');
            const balance = await walletManagerMongo.getBalance(userId);
            
            if (balance === null) {
              await interaction.editReply('❌ Could not fetch balance. Please try again.');
              return;
            }

            const embed = new EmbedBuilder()
              .setColor(0x0099FF)
              .setTitle('💰 Your Wallet Balance')
              .addFields(
                { name: 'Address', value: `\`${wallet.address}\``, inline: false },
                { name: 'ETH Balance', value: `${parseFloat(balance).toFixed(6)} ETH`, inline: true }
              )
              .setTimestamp();

            await interaction.editReply({ content: '', embeds: [embed] });

          } else if (subcommand === 'address') {
            const wallet = await databaseManager.getLegacyWallet(userId);
            if (!wallet) {
              await interaction.reply('❌ You don\'t have a wallet yet. Use `/wallet create` first.');
              return;
            }

            const embed = new EmbedBuilder()
              .setColor(0xFF9900)
              .setTitle('📋 Your Wallet Address')
              .addFields(
                { name: 'Address', value: `\`${wallet.address}\``, inline: false },
                { name: 'Created', value: new Date(wallet.createdAt).toLocaleDateString(), inline: true },
                { name: '🗄️ Storage', value: 'Stored securely in MongoDB', inline: true }
              )
              .setTimestamp();

            await interaction.reply({ embeds: [embed] });

          } else if (subcommand === 'send') {
            const wallet = await databaseManager.getLegacyWallet(userId);
            if (!wallet) {
              await interaction.reply('❌ You don\'t have a wallet yet. Use `/wallet create` first.');
              return;
            }

            const toAddress = interaction.options.getString('to', true);
            const amount = interaction.options.getString('amount', true);

            // Basic validation
            if (!toAddress.match(/^0x[a-fA-F0-9]{40}$/)) {
              await interaction.reply('❌ Invalid recipient address format.');
              return;
            }

            if (isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
              await interaction.reply('❌ Invalid amount.');
              return;
            }

            await interaction.reply(`📤 Sending ${amount} ETH to ${toAddress}...`);
            
            const txHash = await walletManagerMongo.sendEth(userId, toAddress, amount);
            
            if (!txHash) {
              await interaction.editReply('❌ Transaction failed. Please check your balance and try again.');
              return;
            }

            const embed = new EmbedBuilder()
              .setColor(0x00FF00)
              .setTitle('✅ Transaction Sent!')
              .addFields(
                { name: 'To', value: `\`${toAddress}\``, inline: false },
                { name: 'Amount', value: `${amount} ETH`, inline: true },
                { name: 'Transaction Hash', value: `\`${txHash}\``, inline: false },
                { name: 'Explorer', value: `[View on Etherscan](https://etherscan.io/tx/${txHash})`, inline: false }
              )
              .setTimestamp();

            await interaction.editReply({ content: '', embeds: [embed] });

          } else if (subcommand === 'export') {
            const wallet = await databaseManager.getLegacyWallet(userId);
            if (!wallet) {
              await interaction.reply('❌ You don\'t have a wallet yet. Use `/wallet create` first.');
              return;
            }

            // This is a sensitive operation, so we'll send a DM
            try {
              const privateKey = await walletManagerMongo.exportPrivateKey(userId);
              
              if (!privateKey) {
                await interaction.reply('❌ Could not export private key. Please try again.');
                return;
              }

              // Send a warning message first
              await interaction.reply('🚨 **SECURITY WARNING!** I will send your private key via DM. Never share this with anyone!');

              // Create a very detailed security warning embed
              const warningEmbed = new EmbedBuilder()
                .setColor(0xFF0000)
                .setTitle('🚨 CRITICAL SECURITY WARNING 🚨')
                .setDescription('**YOUR PRIVATE KEY IS EXTREMELY SENSITIVE!**')
                .addFields(
                  { name: '⚠️ NEVER SHARE', value: 'Never share this private key with anyone. It gives FULL control of your wallet!', inline: false },
                  { name: '🔒 STORE SAFELY', value: 'Write it down on paper and store in a secure location. Do not save digitally.', inline: false },
                  { name: '💻 IMPORT TO WALLETS', value: 'You can import this to MetaMask, Trust Wallet, or other crypto wallets.', inline: false },
                  { name: '🗑️ DELETE MESSAGE', value: 'Delete this message after copying your private key!', inline: false }
                )
                .setFooter({ text: 'Anyone with this key can steal ALL your funds!' })
                .setTimestamp();

              const keyEmbed = new EmbedBuilder()
                .setColor(0x000000)
                .setTitle('🔑 Your Private Key')
                .setDescription(`\`\`\`${privateKey}\`\`\``)
                .addFields(
                  { name: 'Wallet Address', value: `\`${wallet.address}\``, inline: false },
                  { name: 'How to Import', value: 'Copy the private key above and paste it into your preferred wallet app (MetaMask, Trust Wallet, etc.)', inline: false }
                )
                .setTimestamp();

              // Try to send DM
              try {
                await interaction.user.send({ embeds: [warningEmbed, keyEmbed] });
                
                await interaction.editReply('✅ Private key sent to your DMs! Please check your direct messages and read all security warnings carefully.');
                
              } catch (dmError) {
                // If DM fails, we'll have to send it in the channel but with extra warnings
                console.error('Could not send DM:', dmError);
                
                await interaction.editReply({
                  content: '⚠️ Could not send DM. Showing private key here - **DELETE THIS MESSAGE IMMEDIATELY AFTER COPYING!**',
                  embeds: [warningEmbed, keyEmbed]
                });

                // Auto-delete the message after 60 seconds for security
                setTimeout(async () => {
                  try {
                    await interaction.deleteReply();
                  } catch (deleteError) {
                    console.error('Could not auto-delete message:', deleteError);
                  }
                }, 60000);
              }

            } catch (error) {
              console.error('Error exporting private key:', error);
              await interaction.reply('❌ Error exporting private key. Please try again.');
            }
          }
        
        } else if (commandName === 'tokens') {
          // Token management and search
          await tokensExecute(interaction);

        } else if (commandName === 'liquidity') {
          // Liquidity sources information
          await liquidityExecute(interaction);

        } else if (commandName === 'supported-tokens') {
          // Show supported tokens on Base chain
          await executeSupportedTokens(interaction);

        } else if (commandName === 'liquidity-sources') {
          // Show DEX liquidity sources
          await executeLiquiditySources(interaction);

        } else {
          await interaction.reply('❌ Unknown command!');
        }

      } catch (error) {
        console.error('Error handling command:', error);
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
        
        if (interaction.replied || interaction.deferred) {
          await interaction.editReply(`❌ Error: ${errorMessage}`);
        } else {
          await interaction.reply(`❌ Error: ${errorMessage}`);
        }
      }
    });
  } catch (error) {
    console.error(error);
  }
});

// Log in to Discord with your client's token
client.login(CLIENT_TOKEN);
