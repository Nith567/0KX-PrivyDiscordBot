import {
  SlashCommandBuilder,
  CommandInteraction,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionFlagsBits,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  ChannelType
} from 'discord.js';
import { serverConfigManager, ChannelConfig } from '../server-config-manager.js';

// Server setup command (Admin only)
export const serverSetupCommand = new SlashCommandBuilder()
  .setName('server-setup')
  .setDescription('Configure verification system for your server (Admin only)')
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator);

export async function executeServerSetup(interaction: CommandInteraction) {
  if (!interaction.guild) {
    await interaction.reply({ content: '❌ This command can only be used in a server!', ephemeral: true });
    return;
  }

  const guildId = interaction.guild.id;
  const serverName = interaction.guild.name;
  const ownerId = interaction.user.id;
  const ownerUsername = interaction.user.username;

  try {
    // Initialize collections if not already done
    await serverConfigManager.initializeCollections();

    // Check if server is already configured
    let serverConfig = await serverConfigManager.getServerConfig(guildId);
    
    if (!serverConfig) {
      // Create new server configuration
      serverConfig = await serverConfigManager.createServerConfig(guildId, serverName, ownerId, ownerUsername);
    }

    // Get all text channels in the server
    const textChannels = interaction.guild.channels.cache
      .filter(channel => channel.type === ChannelType.GuildText)
      .map(channel => ({ id: channel.id, name: channel.name }));

    if (textChannels.length === 0) {
      await interaction.reply({ 
        content: '❌ No text channels found in this server!', 
        ephemeral: true 
      });
      return;
    }

    // Create channel selection embed
    const embed = new EmbedBuilder()
      .setColor(0x0099FF)
      .setTitle('🎛️ Server Verification Setup')
      .setDescription(`**Server:** ${serverName}\n**Subdomain:** \`${serverConfig.subdomainName}.ens\` (fake minted)\n\nSelect channels to configure their verification requirements:`)
      .addFields(
        { name: '📋 Setup Steps', value: '1. Select a channel\n2. Choose verification type\n3. Set country restrictions (if needed)\n4. Repeat for all channels', inline: false }
      );

    // Create channel selection menu
    const channelOptions = textChannels.slice(0, 25).map(channel => // Discord limit is 25 options
      new StringSelectMenuOptionBuilder()
        .setLabel(`#${channel.name}`)
        .setValue(channel.id)
        .setDescription(`Configure verification for #${channel.name}`)
    );

    const channelSelectMenu = new StringSelectMenuBuilder()
      .setCustomId('select_channel_config')
      .setPlaceholder('Choose a channel to configure...')
      .addOptions(channelOptions);

    const row = new ActionRowBuilder<StringSelectMenuBuilder>()
      .addComponents(channelSelectMenu);

    await interaction.reply({ 
      embeds: [embed], 
      components: [row],
      ephemeral: true 
    });

  } catch (error) {
    console.error('Error in server setup:', error);
    await interaction.reply({ 
      content: '❌ Error setting up server configuration. Please try again.', 
      ephemeral: true 
    });
  }
}

// Demo verification command for testing
export const demoVerifyCommand = new SlashCommandBuilder()
  .setName('demo-verify')
  .setDescription('Demo verification for testing (will be replaced with real verification)');

export async function executeDemoVerify(interaction: CommandInteraction) {
  if (!interaction.guild) {
    await interaction.reply({ content: '❌ This command can only be used in a server!', ephemeral: true });
    return;
  }

  const guildId = interaction.guild.id;
  const userId = interaction.user.id;
  const username = interaction.user.username;

  try {
    await serverConfigManager.initializeCollections();

    // Check if user already exists
    let userVerification = await serverConfigManager.getUserVerification(userId, guildId);
    
    if (userVerification?.verified) {
      await interaction.reply({ 
        content: `✅ You are already verified for country: ${userVerification.selectedCountry}`, 
        ephemeral: true 
      });
      return;
    }

    // Create user verification record if it doesn't exist
    if (!userVerification) {
      userVerification = await serverConfigManager.createUserVerification(userId, guildId, username);
    }

    // Create country selection embed
    const embed = new EmbedBuilder()
      .setColor(0x00FF00)
      .setTitle('🔐 Demo Verification')
      .setDescription('Select your country to complete demo verification:')
      .addFields(
        { name: '⚠️ Demo Mode', value: 'This is a demo verification. Real verification will use passport scanning.', inline: false }
      );

    // Create country selection buttons
    const countries = serverConfigManager.getAvailableCountries();
    const buttons = countries.map(country => 
      new ButtonBuilder()
        .setCustomId(`demo_verify_${country.toLowerCase().replace(/\s+/g, '_')}`)
        .setLabel(`${serverConfigManager.getCountryFlag(country)} ${country}`)
        .setStyle(ButtonStyle.Primary)
    );

    // Split buttons into rows (max 5 per row)
    const rows = [];
    for (let i = 0; i < buttons.length; i += 5) {
      const row = new ActionRowBuilder<ButtonBuilder>()
        .addComponents(buttons.slice(i, i + 5));
      rows.push(row);
    }

    await interaction.reply({ 
      embeds: [embed], 
      components: rows,
      ephemeral: true 
    });

  } catch (error) {
    console.error('Error in demo verify:', error);
    await interaction.reply({ 
      content: '❌ Error starting verification. Please try again.', 
      ephemeral: true 
    });
  }
}

// Check verification status command
export const verifyStatusCommand = new SlashCommandBuilder()
  .setName('verify-status')
  .setDescription('Check your verification status');

export async function executeVerifyStatus(interaction: CommandInteraction) {
  if (!interaction.guild) {
    await interaction.reply({ content: '❌ This command can only be used in a server!', ephemeral: true });
    return;
  }

  const guildId = interaction.guild.id;
  const userId = interaction.user.id;

  try {
    await serverConfigManager.initializeCollections();

    const userVerification = await serverConfigManager.getUserVerification(userId, guildId);
    const serverConfig = await serverConfigManager.getServerConfig(guildId);

    if (!userVerification) {
      await interaction.reply({ 
        content: '❌ No verification record found. Use `/demo-verify` to start verification.', 
        ephemeral: true 
      });
      return;
    }

    const embed = new EmbedBuilder()
      .setColor(userVerification.verified ? 0x00FF00 : 0xFF9900)
      .setTitle('🔐 Verification Status')
      .addFields(
        { name: 'Status', value: userVerification.verified ? '✅ Verified' : '⏳ Pending', inline: true },
        { name: 'Country', value: userVerification.selectedCountry || 'Not selected', inline: true },
        { name: 'Server Subdomain', value: serverConfig?.subdomainName + '.ens' || 'Not configured', inline: true }
      );

    if (userVerification.verified && userVerification.allowedChannels.length > 0) {
      const channelList = userVerification.allowedChannels
        .map(channelId => `<#${channelId}>`)
        .join(', ');
      
      embed.addFields(
        { name: 'Accessible Channels', value: channelList, inline: false }
      );
    }

    await interaction.reply({ embeds: [embed], ephemeral: true });

  } catch (error) {
    console.error('Error checking verification status:', error);
    await interaction.reply({ 
      content: '❌ Error checking verification status. Please try again.', 
      ephemeral: true 
    });
  }
}
