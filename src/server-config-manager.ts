import { Collection } from 'mongodb';
import { databaseManager } from './database-manager.js';

export interface ChannelConfig {
  channelId: string;
  name: string;
  restrictionType: 'NONE' | 'VERIFIED_ONLY' | 'COUNTRY_SPECIFIC';
  allowedCountries: string[];
}

export interface ServerConfig {
  guildId: string;
  serverName: string;
  ownerId: string;
  ownerUsername: string;
  subdomainName: string; // e.g., "ishowspeed"
  setupComplete: boolean;
  channels: ChannelConfig[];
  createdAt: Date;
  updatedAt: Date;
}

export interface UserVerification {
  userId: string;
  guildId: string;
  username: string;
  verified: boolean;
  selectedCountry: string | null;
  walletAddress: string | null;
  allowedChannels: string[];
  verifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

class ServerConfigManager {
  private serverConfigCollection: Collection<ServerConfig> | null = null;
  private userVerificationCollection: Collection<UserVerification> | null = null;

  async initializeCollections() {
    try {
      await databaseManager.connect();
      // Access the database through the databaseManager's private property
      const db = (databaseManager as any).db;
      if (!db) {
        throw new Error('Database not connected');
      }
      
      this.serverConfigCollection = db.collection('server_configs') as Collection<ServerConfig>;
      this.userVerificationCollection = db.collection('user_verifications') as Collection<UserVerification>;
      
      // Create indexes for better performance
      if (this.serverConfigCollection) {
        await this.serverConfigCollection.createIndex({ guildId: 1 }, { unique: true });
      }
      if (this.userVerificationCollection) {
        await this.userVerificationCollection.createIndex({ userId: 1, guildId: 1 }, { unique: true });
      }
      
      console.log('✅ Server config collections initialized');
    } catch (error) {
      console.error('❌ Error initializing server config collections:', error);
    }
  }

  // Server Configuration Methods
  async createServerConfig(guildId: string, serverName: string, ownerId: string, ownerUsername: string): Promise<ServerConfig> {
    if (!this.serverConfigCollection) {
      throw new Error('Server config collection not initialized');
    }

    const subdomainName = serverName.toLowerCase().replace(/[^a-z0-9]/g, '');
    
    const serverConfig: ServerConfig = {
      guildId,
      serverName,
      ownerId,
      ownerUsername,
      subdomainName,
      setupComplete: false,
      channels: [],
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await this.serverConfigCollection.insertOne(serverConfig);
    console.log(`✅ Created server config for ${serverName} (${guildId})`);
    
    return serverConfig;
  }

  async getServerConfig(guildId: string): Promise<ServerConfig | null> {
    if (!this.serverConfigCollection) {
      throw new Error('Server config collection not initialized');
    }
    
    return await this.serverConfigCollection.findOne({ guildId });
  }

  async updateServerChannels(guildId: string, channels: ChannelConfig[]): Promise<void> {
    if (!this.serverConfigCollection) {
      throw new Error('Server config collection not initialized');
    }

    await this.serverConfigCollection.updateOne(
      { guildId },
      { 
        $set: { 
          channels,
          setupComplete: true,
          updatedAt: new Date()
        }
      }
    );
    
    console.log(`✅ Updated channel configuration for guild ${guildId}`);
  }

  // User Verification Methods
  async createUserVerification(userId: string, guildId: string, username: string, walletAddress?: string): Promise<UserVerification> {
    if (!this.userVerificationCollection) {
      throw new Error('User verification collection not initialized');
    }

    const userVerification: UserVerification = {
      userId,
      guildId,
      username,
      verified: false,
      selectedCountry: null,
      walletAddress: walletAddress || null,
      allowedChannels: [],
      verifiedAt: null,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await this.userVerificationCollection.replaceOne(
      { userId, guildId },
      userVerification,
      { upsert: true }
    );
    
    console.log(`✅ Created user verification for ${username} (${userId})`);
    
    return userVerification;
  }

  async getUserVerification(userId: string, guildId: string): Promise<UserVerification | null> {
    if (!this.userVerificationCollection) {
      throw new Error('User verification collection not initialized');
    }
    
    return await this.userVerificationCollection.findOne({ userId, guildId });
  }

  async verifyUser(userId: string, guildId: string, selectedCountry: string): Promise<void> {
    if (!this.userVerificationCollection) {
      throw new Error('User verification collection not initialized');
    }

    // Get server config to determine allowed channels
    const serverConfig = await this.getServerConfig(guildId);
    if (!serverConfig) {
      throw new Error('Server configuration not found');
    }

    // Calculate allowed channels based on verification and country
    const allowedChannels: string[] = [];
    
    for (const channel of serverConfig.channels) {
      if (channel.restrictionType === 'NONE') {
        allowedChannels.push(channel.channelId);
      } else if (channel.restrictionType === 'VERIFIED_ONLY') {
        allowedChannels.push(channel.channelId); // User is now verified
      } else if (channel.restrictionType === 'COUNTRY_SPECIFIC') {
        if (channel.allowedCountries.includes(selectedCountry)) {
          allowedChannels.push(channel.channelId);
        }
      }
    }

    await this.userVerificationCollection.updateOne(
      { userId, guildId },
      { 
        $set: { 
          verified: true,
          selectedCountry,
          allowedChannels,
          verifiedAt: new Date(),
          updatedAt: new Date()
        }
      }
    );
    
    console.log(`✅ Verified user ${userId} for country ${selectedCountry}`);
  }

  async isUserVerified(userId: string, guildId: string): Promise<boolean> {
    const userVerification = await this.getUserVerification(userId, guildId);
    return userVerification?.verified || false;
  }

  async canUserAccessChannel(userId: string, guildId: string, channelId: string): Promise<boolean> {
    const userVerification = await this.getUserVerification(userId, guildId);
    if (!userVerification) {
      // Check if channel requires no restrictions
      const serverConfig = await this.getServerConfig(guildId);
      if (serverConfig) {
        const channel = serverConfig.channels.find(c => c.channelId === channelId);
        return channel?.restrictionType === 'NONE';
      }
      return false;
    }
    
    return userVerification.allowedChannels.includes(channelId);
  }

  // Helper method to get available countries
  getAvailableCountries(): string[] {
    return ['USA', 'India', 'China', 'Canada', 'United Kingdom'];
  }

  // Helper method to get country flag emoji
  getCountryFlag(country: string): string {
    const flags: { [key: string]: string } = {
      'USA': '🇺🇸',
      'India': '🇮🇳',
      'China': '🇨🇳',
      'Canada': '🇨🇦',
      'United Kingdom': '🇬🇧'
    };
    return flags[country] || '🌍';
  }
}

export const serverConfigManager = new ServerConfigManager();
