import dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';

// Generate an ephemeral dev secret if none is provided locally; require JWT_SECRET in production.
const devFallbackSecret = crypto.randomBytes(32).toString('hex');

if (isProduction && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in production environment.');
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET || devFallbackSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  dbDriver: process.env.DB_DRIVER || 'local',
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
};
