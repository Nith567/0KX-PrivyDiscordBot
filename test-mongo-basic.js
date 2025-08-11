import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';

dotenv.config();

async function testBasicConnection() {
  console.log('🧪 Testing basic MongoDB connection...');
  
  const uri = process.env.MONGODB_URI || "mongodb+srv://nithinkatkam504106:skill123@cluster0.wptvipi.mongodb.net/test?retryWrites=true&w=majority";
  
  console.log('📍 URI:', uri.replace(/\/\/.*@/, '//***:***@')); // Hide credentials in log
  
  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 15000,
    connectTimeoutMS: 15000,
    socketTimeoutMS: 15000,
  });
  
  try {
    console.log('🔌 Attempting connection...');
    await client.connect();
    
    console.log('✅ Connected! Testing database operations...');
    
    // Test ping
    const adminDb = client.db("admin");
    const pingResult = await adminDb.command({ ping: 1 });
    console.log('📍 Ping result:', pingResult);
    
    // Test creating a document
    const db = client.db("discord_bot_test");
    const collection = db.collection("test_collection");
    
    const testDoc = {
      message: "Hello from Discord bot!",
      timestamp: new Date(),
      user: "test_user"
    };
    
    console.log('📝 Inserting test document...');
    const insertResult = await collection.insertOne(testDoc);
    console.log('✅ Document inserted with ID:', insertResult.insertedId);
    
    // Read it back
    console.log('🔍 Reading document back...');
    const foundDoc = await collection.findOne({ _id: insertResult.insertedId });
    console.log('📄 Found document:', foundDoc);
    
    // Clean up
    await collection.deleteOne({ _id: insertResult.insertedId });
    console.log('🗑️ Test document cleaned up');
    
    console.log('🎉 All tests passed! MongoDB connection is working!');
    
  } catch (error) {
    console.error('❌ Connection failed:', error.message);
    if (error.code) {
      console.error('Error code:', error.code);
    }
  } finally {
    await client.close();
    console.log('🔌 Connection closed');
  }
}

testBasicConnection();
