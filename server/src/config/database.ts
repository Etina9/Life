import { PrismaClient } from '@prisma/client';

// For Prisma 7, we need to use withAccelerate or provide adapter
// For local development, we can use empty object which will use direct connection
const prisma = new PrismaClient();

export default prisma;
