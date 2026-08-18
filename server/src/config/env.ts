import "dotenv/config";

const requiredEnv = (name: string): string => {
    const value = process.env[name];

    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }

    return value;
};

const optionalEnv = (name: string): string | undefined => {
    return process.env[name];
};

const port = Number(process.env.PORT ?? 4000);

if (!Number.isInteger(port) || port <= 0) {
    throw new Error("PORT must be a valid positive integer");
}

export const env = {
    nodeEnv: process.env.NODE_ENV ?? "development",

    port,

    clientUrl: process.env.CLIENT_URL ?? "http://localhost:3000",
    betterAuthUrl: requiredEnv("BETTER_AUTH_URL"),
    databaseUrl: requiredEnv("DATABASE_URL"),
    authSecret: optionalEnv("AUTH_SECRET"),
    openAiApiKey: requiredEnv("OPENAI_API_KEY"),
    // anthropicApiKey: requiredEnv("ANTHROPIC_API_KEY"),
    pineconeApiKey: requiredEnv("PINECONE_API_KEY"),
    cloudinaryCloudName: requiredEnv("CLOUDINARY_CLOUD_NAME"),
    cloudinaryApiKey: requiredEnv("CLOUDINARY_API_KEY"),
    cloudinaryApiSecret: requiredEnv("CLOUDINARY_API_SECRET"),
    tavilyApiKey: optionalEnv("TAVILY_API_KEY"),
    firecrawlApiKey: optionalEnv("FIRECRAWL_API_KEY"),
};

export { requiredEnv, optionalEnv };