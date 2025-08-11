import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { privyWalletManager } from '../privy-wallet-manager.js';
import { userMappingManager } from '../user-mapping-manager.js';
import { okxDexAPI } from '../okx-dex-api.js';

export const data = new SlashCommandBuilder()
  .setName('privywallet')
  .setDescription('Manage your Privy wallet')
  .addSubcommand(subcommand =>
    subcommand
      .setName('create')
      .setDescription('Create a new Privy wallet (non-custodial)')
      .addStringOption(option =>
        option
          .setName('chain')
          .setDescription('Blockchain network')
          .setRequired(false)
          .addChoices(
            { name: 'Ethereum', value: 'ethereum' },
            { name: 'Polygon', value: 'polygon' },
            { name: 'BSC', value: 'bsc' }
          )
      )
  )
  .addSubcommand(subcommand =>
    subcommand
      .setName('info')
      .setDescription('Get your wallet information')
  )
  .addSubcommand(subcommand =>
    subcommand
      .setName('balance')
      .setDescription('Check your wallet balance')
      .addStringOption(option =>
        option
          .setName('token')
          .setDescription('Token symbol (default: ETH)')
          .setRequired(false)
      )
  )
  .addSubcommand(subcommand =>
    subcommand
      .setName('swap')
      .setDescription('Execute a token swap using OKX DEX')
      .addStringOption(option =>
        option
          .setName('from')
          .setDescription('Token to swap from (symbol or address)')
          .setRequired(true)
      )
      .addStringOption(option =>
        option
          .setName('to')
          .setDescription('Token to swap to (symbol or address)')
          .setRequired(true)
      )
      .addStringOption(option =>
        option
          .setName('amount')
          .setDescription('Amount to swap')
          .setRequired(true)
      )
      .addStringOption(option =>
        option
          .setName('slippage')
          .setDescription('Slippage tolerance (default: 1%)')
          .setRequired(false)
      )
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  const subcommand = interaction.options.getSubcommand();
  const userId = interaction.user.id;

  try {
    switch (subcommand) {
      case 'create':
        await handleCreateWallet(interaction, userId);
        break;
      case 'info':
        await handleWalletInfo(interaction, userId);
        break;
      case 'balance':
        await handleBalance(interaction, userId);
        break;
      case 'swap':
        await handleSwap(interaction, userId);
        break;
      default:
        await interaction.reply({ content: 'Unknown subcommand!', ephemeral: true });
    }
  } catch (error) {
    console.error('Error in privy wallet command:', error);
    await interaction.reply({ 
      content: '❌ An error occurred while processing your request.', 
      ephemeral: true 
    });
  }
}

async function handleCreateWallet(interaction: ChatInputCommandInteraction, userId: string) {
  await interaction.deferReply({ ephemeral: true });

  // Check if user already has a wallet
  if (await userMappingManager.hasWallet(userId)) {
    const mapping = await userMappingManager.getMapping(userId);
    const embed = new EmbedBuilder()
      .setColor('#FFA500')
      .setTitle('⚠️ Wallet Already Exists')
      .setDescription(`You already have a Privy wallet!`)
      .addFields(
        { name: '📍 Address', value: `\`${mapping?.walletAddress}\``, inline: false },
        { name: '🔗 Wallet ID', value: `\`${mapping?.privyWalletId}\``, inline: false }
      )
      .setTimestamp();

    await interaction.editReply({ embeds: [embed] });
    return;
  }

  const chainType = interaction.options.getString('chain') || 'ethereum';

  try {
    // Create wallet using Privy
    const wallet = await privyWalletManager.createWallet(userId, chainType);
    
    if (!wallet) {
      await interaction.editReply({ 
        content: '❌ Failed to create wallet. Please try again later.' 
      });
      return;
    }

    // Save the mapping
    userMappingManager.addMapping(userId, wallet.id, wallet.address, chainType);

    const embed = new EmbedBuilder()
      .setColor('#00FF00')
      .setTitle('🎉 Privy Wallet Created Successfully!')
      .setDescription('Your non-custodial wallet has been created with Privy!')
      .addFields(
        { name: '📍 Address', value: `\`${wallet.address}\``, inline: false },
        { name: '⛓️ Chain', value: chainType.toUpperCase(), inline: true },
        { name: '🔒 Security', value: 'Non-custodial (MPC)', inline: true },
        { name: '🔑 Private Keys', value: 'Never exposed to our servers', inline: false },
        { name: '� **IMPORTANT: Funding Required**', value: '⚠️ **You must fund this address before using DEX features!**\nTransfer ETH, USDC, or other tokens to this address.', inline: false },
        { name: '🔄 How It Works', value: 'We use Privy API to create/manage your wallet, but **YOU control the funds**. Send crypto to the address above to get started.', inline: false },
        { name: '�💡 Security Note', value: 'Your wallet is secured by Privy\'s MPC technology. No single party controls your private keys!', inline: false }
      )
      .setTimestamp();

    await interaction.editReply({ embeds: [embed] });

  } catch (error) {
    console.error('Error creating Privy wallet:', error);
    await interaction.editReply({ 
      content: '❌ Failed to create wallet. Please check your Privy configuration.' 
    });
  }
}

async function handleWalletInfo(interaction: ChatInputCommandInteraction, userId: string) {
  await interaction.deferReply({ ephemeral: true });

  const mapping = await userMappingManager.getMapping(userId);
  if (!mapping) {
    await interaction.editReply({ 
      content: '❌ You don\'t have a wallet yet. Use `/privywallet create` to create one!' 
    });
    return;
  }

  try {
    // Get wallet details from Privy
    const wallet = await privyWalletManager.getWallet(mapping.privyWalletId);
    
    if (!wallet) {
      await interaction.editReply({ 
        content: '❌ Could not fetch wallet information from Privy.' 
      });
      return;
    }

    const embed = new EmbedBuilder()
      .setColor('#0099FF')
      .setTitle('👛 Your Privy Wallet')
      .addFields(
        { name: '📍 Address', value: `\`${wallet.address}\``, inline: false },
        { name: '🆔 Wallet ID', value: `\`${wallet.id}\``, inline: false },
        { name: '⛓️ Chain Type', value: wallet.chain_type.toUpperCase(), inline: true },
        { name: '📅 Created', value: new Date(wallet.created_at * 1000).toLocaleDateString(), inline: true },
        { name: '🔒 Security', value: 'MPC (Multi-Party Computation)', inline: false },
        { name: '🛡️ Custody', value: 'Non-custodial - You control your funds', inline: false },
        { name: '💰 Funding', value: '**You must fund this address to use DEX features.**\nTransfer ETH, USDC, or other tokens to the address above.', inline: false },
        { name: '⚙️ API Integration', value: 'We use Privy API to manage your wallet, but funds remain under your control.', inline: false }
      )
      .setTimestamp();

    await interaction.editReply({ embeds: [embed] });

  } catch (error) {
    console.error('Error fetching wallet info:', error);
    await interaction.editReply({ 
      content: '❌ Failed to fetch wallet information.' 
    });
  }
}

async function handleBalance(interaction: ChatInputCommandInteraction, userId: string) {
  await interaction.deferReply({ ephemeral: true });

  const mapping = await userMappingManager.getMapping(userId);
  if (!mapping) {
    await interaction.editReply({ 
      content: '❌ You don\'t have a wallet yet. Use `/privywallet create` to create one!' 
    });
    return;
  }

  const token = interaction.options.getString('token') || 'ETH';

  // For now, just show the address and note about balance checking
  const embed = new EmbedBuilder()
    .setColor('#0099FF')
    .setTitle('💰 Wallet Balance')
    .setDescription(`Check your balance for token: **${token.toUpperCase()}**`)
    .addFields(
      { name: '📍 Wallet Address', value: `\`${mapping.walletAddress}\``, inline: false },
      { name: '💡 Note', value: 'You can check your balance on blockchain explorers like Etherscan, or we can integrate with a balance API.', inline: false }
    )
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
}

async function handleSwap(interaction: ChatInputCommandInteraction, userId: string) {
  await interaction.deferReply({ ephemeral: true });

  const mapping = await userMappingManager.getMapping(userId);
  if (!mapping) {
    await interaction.editReply({ 
      content: '❌ You don\'t have a wallet yet. Use `/privywallet create` to create one!' 
    });
    return;
  }

  const fromToken = interaction.options.getString('from')!;
  const toToken = interaction.options.getString('to')!;
  const amount = interaction.options.getString('amount')!;
  const slippage = interaction.options.getString('slippage') || '1';

  try {
    // Get swap quote from OKX
    console.log(`🔄 Getting OKX swap quote: ${amount} ${fromToken} → ${toToken}`);
    
    const swapQuote = await okxDexAPI.getSwapTransaction(
      '1', // Ethereum mainnet
      fromToken,
      toToken,
      amount,
      mapping.walletAddress,
      slippage
    );

    if (!swapQuote) {
      await interaction.editReply({
        content: '❌ Could not get swap quote from OKX DEX. Please check your token symbols and try again.'
      });
      return;
    }

    // Show quote first
    const quoteEmbed = new EmbedBuilder()
      .setColor('#FFA500')
      .setTitle('📊 Swap Quote from OKX DEX')
      .setDescription(`Preview for swapping **${amount} ${fromToken}** to **${toToken}**`)
      .addFields(
        { name: '💱 From', value: `${amount} ${fromToken}`, inline: true },
        { name: '💱 To', value: `~${swapQuote.toTokenAmount} ${toToken}`, inline: true },
        { name: '📈 Slippage', value: `${slippage}%`, inline: true },
        { name: '⛽ Gas Estimate', value: swapQuote.estimateGasFee || 'N/A', inline: true },
        { name: '🔗 Router', value: swapQuote.routerAddress || 'N/A', inline: true }
      )
      .setFooter({ text: 'React with ✅ to execute this swap' })
      .setTimestamp();

    const message = await interaction.editReply({ embeds: [quoteEmbed] });
    await message.react('✅');
    await message.react('❌');

    // Wait for user confirmation
    const filter = (reaction: any, user: any) => {
      return ['✅', '❌'].includes(reaction.emoji.name) && user.id === userId;
    };

    try {
      const collected = await message.awaitReactions({ filter, max: 1, time: 60000, errors: ['time'] });
      const reaction = collected.first();

      if (reaction?.emoji.name === '❌') {
        await interaction.followUp({ content: '❌ Swap cancelled.', ephemeral: true });
        return;
      }

      if (reaction?.emoji.name === '✅') {
        // Execute the swap
        await interaction.followUp({ content: '🔄 Executing swap...', ephemeral: true });

        const swapResult = await privyWalletManager.executeOKXSwap(
          mapping.privyWalletId,
          {
            to: swapQuote.routerAddress,
            data: swapQuote.data,
            value: swapQuote.value || '0',
            gasLimit: swapQuote.estimateGas
          },
          '1' // Ethereum mainnet
        );

        if (swapResult) {
          const successEmbed = new EmbedBuilder()
            .setColor('#00FF00')
            .setTitle('✅ Swap Executed Successfully!')
            .addFields(
              { name: '🔗 Transaction Hash', value: `\`${swapResult.data.hash}\``, inline: false },
              { name: '💱 Swap', value: `${amount} ${fromToken} → ${toToken}`, inline: false },
              { name: '📍 Wallet', value: `\`${mapping.walletAddress}\``, inline: false }
            )
            .setTimestamp();

          await interaction.followUp({ embeds: [successEmbed], ephemeral: true });
        } else {
          await interaction.followUp({ 
            content: '❌ Failed to execute swap. Please try again later.', 
            ephemeral: true 
          });
        }
      }
    } catch (error) {
      await interaction.followUp({ 
        content: '⏰ Swap confirmation timed out. Please try again.', 
        ephemeral: true 
      });
    }

  } catch (error) {
    console.error('Error in swap:', error);
    await interaction.editReply({ 
      content: '❌ Failed to process swap request.' 
    });
  }
}
