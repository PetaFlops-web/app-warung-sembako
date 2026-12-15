import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { prisma } from '../src/config/prisma.ts'
import { Role } from '../src/generated/prisma/client.ts'

const BCRYPT_SALT_ROUNDS = 10
const MIN_PASSWORD_LENGTH = 6
const ALLOWED_DATABASE_NAME = 'db_warungsembako'
const DEFAULT_OWNER_EMAIL = 'owner.dev@example.test'
const DEFAULT_KEEPER_EMAIL = 'keeper.dev@example.test'

interface SeedAccountSpec {
  name: string
  email: string
  password: string
  role: Role
}

function assertSafeEnvironment(): void {
  if (process.env['NODE_ENV'] === 'production') {
    throw new Error('Refusing to run development seeder when NODE_ENV=production.')
  }

  if (process.env['DEV_SEED_ENABLED'] !== 'true') {
    throw new Error('Development seeder is disabled. Set DEV_SEED_ENABLED=true to run.')
  }

  const databaseUrl = process.env['DATABASE_URL']
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required.')
  }

  let parsedUrl: URL
  try {
    parsedUrl = new URL(databaseUrl)
  } catch {
    throw new Error('DATABASE_URL is not a valid URL.')
  }

  if (parsedUrl.protocol !== 'postgresql:' && parsedUrl.protocol !== 'postgres:') {
    throw new Error('DATABASE_URL must use postgresql:// or postgres:// protocol.')
  }

  if (parsedUrl.hostname !== 'localhost' && parsedUrl.hostname !== '127.0.0.1') {
    throw new Error('DATABASE_URL host must be localhost or 127.0.0.1.')
  }

  if (parsedUrl.port !== '5432') {
    throw new Error('DATABASE_URL port must be 5432.')
  }

  const dbName = parsedUrl.pathname.replace(/^\//, '')
  if (dbName !== ALLOWED_DATABASE_NAME) {
    throw new Error(`DATABASE_URL database name must be ${ALLOWED_DATABASE_NAME}.`)
  }
}

function validateEmail(email: string, label: string): string {
  const normalized = email.trim().toLowerCase()
  const atIndex = normalized.indexOf('@')
  if (atIndex <= 0 || atIndex === normalized.length - 1) {
    throw new Error(`${label} must be a valid email address.`)
  }
  const domain = normalized.slice(atIndex + 1)
  if (!domain.endsWith('.test')) {
    throw new Error(`${label} must use the .test domain.`)
  }
  return normalized
}

function validatePassword(password: string | undefined, label: string): string {
  if (!password || password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`${label} is required and must be at least ${MIN_PASSWORD_LENGTH} characters.`)
  }
  return password
}

function loadSeedSpecs(): SeedAccountSpec[] {
  const ownerEmail = validateEmail(
    process.env['DEV_SEED_OWNER_EMAIL'] ?? DEFAULT_OWNER_EMAIL,
    'DEV_SEED_OWNER_EMAIL',
  )
  const keeperEmail = validateEmail(
    process.env['DEV_SEED_KEEPER_EMAIL'] ?? DEFAULT_KEEPER_EMAIL,
    'DEV_SEED_KEEPER_EMAIL',
  )

  if (ownerEmail === keeperEmail) {
    throw new Error('Owner and Keeper development emails must be different.')
  }

  const ownerPassword = validatePassword(
    process.env['DEV_SEED_OWNER_PASSWORD'],
    'DEV_SEED_OWNER_PASSWORD',
  )
  const keeperPassword = validatePassword(
    process.env['DEV_SEED_KEEPER_PASSWORD'],
    'DEV_SEED_KEEPER_PASSWORD',
  )

  return [
    {
      name: 'Development Owner',
      email: ownerEmail,
      password: ownerPassword,
      role: Role.OWNER,
    },
    {
      name: 'Development Keeper',
      email: keeperEmail,
      password: keeperPassword,
      role: Role.KEEPER,
    },
  ]
}

async function run(): Promise<void> {
  assertSafeEnvironment()
  const specs = loadSeedSpecs()

  const toCreate: SeedAccountSpec[] = []

  for (const spec of specs) {
    const existing = await prisma.user.findUnique({
      where: { email: spec.email },
      select: { id: true, email: true, role: true },
    })

    if (existing) {
      if (existing.role !== spec.role) {
        throw new Error(
          `Role mismatch for ${spec.email}: expected ${spec.role}, found ${existing.role}. Aborting.`,
        )
      }
      console.log(`[seed:dev] Skipping existing ${spec.role} account: ${spec.email}`)
    } else {
      toCreate.push(spec)
    }
  }

  if (toCreate.length === 0) {
    console.log('[seed:dev] No new development accounts to create.')
    return
  }

  const prepared = await Promise.all(
    toCreate.map(async (spec) => ({
      name: spec.name,
      email: spec.email,
      passwordHash: await bcrypt.hash(spec.password, BCRYPT_SALT_ROUNDS),
      role: spec.role,
    })),
  )

  try {
    await prisma.$transaction(async (tx) => {
      for (const account of prepared) {
        await tx.user.create({
          data: {
            name: account.name,
            email: account.email,
            password: account.passwordHash,
            role: account.role,
          },
        })
        console.log(`[seed:dev] Created ${account.role} account: ${account.email}`)
      }
    })
  } catch (err: unknown) {
    if (
      typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      (err as { code?: unknown }).code === 'P2002'
    ) {
      throw new Error('Unique constraint violation while creating development accounts.')
    }
    throw err
  }
}

run()
  .catch((err: unknown) => {
    const message = err instanceof Error ? err.message : 'Unknown error during development seeding.'
    console.error(`[seed:dev] Error: ${message}`)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
