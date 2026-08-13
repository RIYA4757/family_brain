const requiredEnv = (name: string): string => {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
};

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",

  port: Number(process.env.PORT ?? 4000),

  clientUrl: process.env.CLIENT_URL ?? "http://localhost:3000",

  databaseUrl: process.env.DATABASE_URL,

  authSecret: process.env.AUTH_SECRET,

  openAiApiKey: process.env.OPENAI_API_KEY,

  pineconeApiKey: process.env.PINECONE_API_KEY,

  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME,
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY,
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET,

  tavilyApiKey: process.env.TAVILY_API_KEY,

  firecrawlApiKey: process.env.FIRECRAWL_API_KEY,
};

export { requiredEnv };