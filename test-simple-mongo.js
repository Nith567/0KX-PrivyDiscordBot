import { MongoClient, ServerApiVersion } from 'mongodb';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const uri = process.env.MONGODB_URI;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run() {
  try {
    console.log('🔌 Connecting to MongoDB Atlas...');
    // Connect the client to the server (optional starting in v4.7)
    await client.connect();
    
    console.log('📍 Sending ping...');
    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log("✅ Pinged your deployment. You successfully connected to MongoDB!");
    
    // Test basic operations
    console.log('🧪 Testing basic database operations...');
    const db = client.db("discord_bot");
    const collection = db.collection("test");
    
    // Insert a test document
    const testDoc = { message: "Hello MongoDB!", timestamp: new Date() };
    const result = await collection.insertOne(testDoc);
    console.log(`📄 Inserted document with _id: ${result.insertedId}`);
    
    // Find the document
    const foundDoc = await collection.findOne({ _id: result.insertedId });
    console.log('🔍 Found document:', foundDoc);
    
    // Clean up test document
    await collection.deleteOne({ _id: result.insertedId });
    console.log('🗑️ Cleaned up test document');
    
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
  } finally {
    // Ensures that the client will close when you finish/error
    await client.close();
    console.log('🔌 MongoDB connection closed');
  }
}

run().catch(console.dir);
