import { SlashCommandBuilder, CommandInteraction, Guild, GuildMember, Role } from 'discord.js';
import { WalletManager } from '../wallet-manager.js';
import { UserMappingManager } from '../user-mapping-manager.js';
import { ethers } from 'ethers';

const WHALE_THRESHOLD_ETH = 0.1; // 0.1 ETH threshold for whale role
const WHALE_ROLE_NAME = 'Whales';

export const whaleRolesCommand = new SlashCommandBuilder()
  .setName('whale-role')
  .setDescription('Manage whale roles based on ETH balance')
  .addSubcommand(subcommand =>
    subcommand
      .setName('check')
      .setDescription('Check if you qualify for whale role based on your ETH balance')
  )
  .addSubcommand(subcommand =>
    subcommand
      .setName('update')
      .setDescription('Update whale roles for all users (Admin only)')
  )
  .addSubcommand(subcommand =>
    subcommand
      .setName('setup')
      .setDescription('Setup whale role in this server (Admin only)')
  );

export async function executeWhaleRoles(interaction: CommandInteraction) {
  const subcommand = interaction.options.data[0]?.name;
  
  if (!interaction.guild) {
    await interaction.reply({
      content: '❌ This command can only be used in a server!',
      ephemeral: true
    });
    return;
  }

  switch (subcommand) {
    case 'check':
      await handleCheckWhaleStatus(interaction);
      break;
    case 'update':
      await handleUpdateAllWhaleRoles(interaction);
      break;
    case 'setup':
      await handleSetupWhaleRole(interaction);
      break;
    default:
      await interaction.reply({
        content: '❌ Unknown subcommand!',
        ephemeral: true
      });
  }
}

async function handleCheckWhaleStatus(interaction: CommandInteraction) {
  await interaction.deferReply({ ephemeral: true });
  
  try {
    const discordId = interaction.user.id;
    const walletManager = new WalletManager();
    const userMappingManager = new UserMappingManager();
    
    // Try to get balance from either wallet type
    let ethBalance: string | null = null;
    let walletType = '';
    
    // Check Privy wallet first (recommended)
    const privyMapping = userMappingManager.getMapping(discordId);
    if (privyMapping) {
      // Get balance for the Privy wallet address
      const provider = new ethers.JsonRpcProvider(
        process.env.BASE_RPC_URL || 'https://base-mainnet.g.alchemy.com/v2/POcytJtZjkzStgaMseE9BxpHexaC4Tfj'
      );
      try {
        const mapping = await privyMapping;
        if (mapping) {
          const balance = await provider.getBalance(mapping.walletAddress);
          ethBalance = ethers.formatEther(balance);
          walletType = 'Privy';
        }
      } catch (error) {
        console.error('Error getting Privy wallet balance:', error);
      }
    } else {
      // Check legacy wallet
      ethBalance = await walletManager.getBalance(discordId);
      walletType = 'Legacy';
    }
    
    if (!ethBalance) {
      await interaction.editReply({
        content: '❌ You don\'t have a wallet yet! Create one with `/privywallet create` or `/wallet create`.'
      });
      return;
    }
    
    const balanceNumber = parseFloat(ethBalance);
    const isWhale = balanceNumber >= WHALE_THRESHOLD_ETH;
    
    const statusEmoji = isWhale ? '🐋' : '🐟';
    const statusText = isWhale ? 'qualify for' : 'do not qualify for';
    
    await interaction.editReply({
      content: `${statusEmoji} **Whale Status Check**\n\n` +
               `💰 Your ETH Balance: **${parseFloat(ethBalance).toFixed(4)} ETH** (${walletType} wallet)\n` +
               `🎯 Whale Threshold: **${WHALE_THRESHOLD_ETH} ETH**\n` +
               `📊 Status: You **${statusText}** the whale role!\n\n` +
               `${isWhale ? '🎉 You\'re a whale! Use `/whale-role update` to get your role.' : '💪 Keep accumulating ETH to become a whale!'}`
    });
    
    // Auto-assign role if user qualifies and role exists
    if (isWhale) {
      await tryAssignWhaleRole(interaction, interaction.user.id);
    }
    
  } catch (error) {
    console.error('Error checking whale status:', error);
    await interaction.editReply({
      content: '❌ Error checking your whale status. Please try again later.'
    });
  }
}

async function handleUpdateAllWhaleRoles(interaction: CommandInteraction) {
  // Check if user has admin permissions
  if (!interaction.memberPermissions?.has('Administrator')) {
    await interaction.reply({
      content: '❌ You need Administrator permissions to update whale roles for all users!',
      ephemeral: true
    });
    return;
  }
  
  await interaction.deferReply();
  
  try {
    const guild = interaction.guild!;
    const walletManager = new WalletManager();
    const userMappingManager = new UserMappingManager();
    
    // Get whale role
    const whaleRole = await getOrCreateWhaleRole(guild);
    if (!whaleRole) {
      await interaction.editReply({
        content: '❌ Could not find or create whale role! Use `/whale-role setup` first.'
      });
      return;
    }
    
    let updatedCount = 0;
    let whaleCount = 0;
    let processedCount = 0;
    
    // Get all guild members
    const members = await guild.members.fetch();
    
    // Setup provider for Privy wallet balance checks
    const provider = new ethers.JsonRpcProvider(
      process.env.BASE_RPC_URL || 'https://base-mainnet.g.alchemy.com/v2/POcytJtZjkzStgaMseE9BxpHexaC4Tfj'
    );
    
    for (const [memberId, member] of members) {
      // Skip bots
      if (member.user.bot) continue;
      
      processedCount++;
      
      try {
        // Check both wallet types
        let ethBalance: string | null = null;
        
        // Check Privy wallet first
        const privyMapping = userMappingManager.getMapping(memberId);
        if (privyMapping) {
          try {
            const mapping = await privyMapping;
            if (mapping) {
              const balance = await provider.getBalance(mapping.walletAddress);
              ethBalance = ethers.formatEther(balance);
            }
          } catch (error) {
            console.error(`Error getting Privy wallet balance for ${memberId}:`, error);
          }
        } else {
          // Check legacy wallet
          ethBalance = await walletManager.getBalance(memberId);
        }
        
        if (ethBalance) {
          const balanceNumber = parseFloat(ethBalance);
          const isWhale = balanceNumber >= WHALE_THRESHOLD_ETH;
          const hasWhaleRole = member.roles.cache.has(whaleRole.id);
          
          if (isWhale && !hasWhaleRole) {
            // Add whale role
            await member.roles.add(whaleRole);
            updatedCount++;
            whaleCount++;
          } else if (!isWhale && hasWhaleRole) {
            // Remove whale role
            await member.roles.remove(whaleRole);
            updatedCount++;
          } else if (isWhale) {
            whaleCount++;
          }
        }
        
        // Add small delay to avoid rate limits
        await new Promise(resolve => setTimeout(resolve, 100));
        
      } catch (error) {
        console.error(`Error processing member ${memberId}:`, error);
        // Continue with next member
      }
    }
    
    await interaction.editReply({
      content: `🐋 **Whale Role Update Complete!**\n\n` +
               `👥 Members Processed: **${processedCount}**\n` +
               `🔄 Role Changes Made: **${updatedCount}**\n` +
               `🐋 Current Whales: **${whaleCount}**\n` +
               `💰 Whale Threshold: **${WHALE_THRESHOLD_ETH} ETH**`
    });
    
  } catch (error) {
    console.error('Error updating whale roles:', error);
    await interaction.editReply({
      content: '❌ Error updating whale roles. Please try again later.'
    });
  }
}

async function handleSetupWhaleRole(interaction: CommandInteraction) {
  // Check if user has admin permissions
  if (!interaction.memberPermissions?.has('Administrator')) {
    await interaction.reply({
      content: '❌ You need Administrator permissions to setup whale roles!',
      ephemeral: true
    });
    return;
  }
  
  await interaction.deferReply();
  
  try {
    const guild = interaction.guild!;
    const whaleRole = await getOrCreateWhaleRole(guild);
    
    if (!whaleRole) {
      await interaction.editReply({
        content: '❌ Failed to create whale role! Make sure the bot has Manage Roles permission.'
      });
      return;
    }
    
    await interaction.editReply({
      content: `🐋 **Whale Role Setup Complete!**\n\n` +
               `✅ Role Created: ${whaleRole}\n` +
               `💰 Threshold: **${WHALE_THRESHOLD_ETH} ETH**\n` +
               `🎯 Users with ${WHALE_THRESHOLD_ETH}+ ETH will automatically get this role!\n\n` +
               `**Next Steps:**\n` +
               `• Use \`/whale-role check\` to check your whale status\n` +
               `• Use \`/whale-role update\` to update all users' roles`
    });
    
  } catch (error) {
    console.error('Error setting up whale role:', error);
    await interaction.editReply({
      content: '❌ Error setting up whale role. Please try again later.'
    });
  }
}

async function getOrCreateWhaleRole(guild: Guild): Promise<Role | null> {
  try {
    // Check if whale role already exists
    let whaleRole = guild.roles.cache.find(role => role.name === WHALE_ROLE_NAME);
    
    if (!whaleRole) {
      // Create whale role
      whaleRole = await guild.roles.create({
        name: WHALE_ROLE_NAME,
        color: '#FFD700', // Gold color
        reason: 'Whale role for users with high ETH balance',
        hoist: true, // Display separately in member list
        mentionable: true
      });
    }
    
    return whaleRole;
  } catch (error) {
    console.error('Error creating whale role:', error);
    return null;
  }
}

async function tryAssignWhaleRole(interaction: CommandInteraction, userId: string): Promise<void> {
  try {
    const guild = interaction.guild!;
    const member = await guild.members.fetch(userId);
    const whaleRole = await getOrCreateWhaleRole(guild);
    
    if (whaleRole && !member.roles.cache.has(whaleRole.id)) {
      await member.roles.add(whaleRole);
    }
  } catch (error) {
    console.error('Error assigning whale role:', error);
    // Don't throw error, just log it
  }
}
