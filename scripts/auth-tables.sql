-- Login, offices and invitations (Better Auth 1.7.32). Run once per database: psql "$DATABASE_URL" -1 -f scripts/auth-tables.sql

create table "klerk_users" ("id" text not null primary key, "name" text not null, "email" text not null unique, "emailVerified" boolean not null, "image" text, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz default CURRENT_TIMESTAMP not null);

create table "klerk_sessions" ("id" text not null primary key, "expiresAt" timestamptz not null, "token" text not null unique, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz not null, "ipAddress" text, "userAgent" text, "userId" text not null references "klerk_users" ("id") on delete cascade, "activeOrganizationId" text);

create table "klerk_logins" ("id" text not null primary key, "accountId" text not null, "providerId" text not null, "userId" text not null references "klerk_users" ("id") on delete cascade, "accessToken" text, "refreshToken" text, "idToken" text, "accessTokenExpiresAt" timestamptz, "refreshTokenExpiresAt" timestamptz, "scope" text, "password" text, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz not null);

create table "klerk_verifications" ("id" text not null primary key, "identifier" text not null, "value" text not null, "expiresAt" timestamptz not null, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz default CURRENT_TIMESTAMP not null);

create table "klerk_offices" ("id" text not null primary key, "name" text not null, "slug" text not null unique, "logo" text, "createdAt" timestamptz not null, "metadata" text);

create table "klerk_office_members" ("id" text not null primary key, "organizationId" text not null references "klerk_offices" ("id") on delete cascade, "userId" text not null references "klerk_users" ("id") on delete cascade, "role" text not null, "createdAt" timestamptz not null);

create table "klerk_office_invitations" ("id" text not null primary key, "organizationId" text not null references "klerk_offices" ("id") on delete cascade, "email" text not null, "role" text, "status" text not null, "expiresAt" timestamptz not null, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "inviterId" text not null references "klerk_users" ("id") on delete cascade);

create table "klerk_rate_limits" ("id" text not null primary key, "key" text not null unique, "count" integer not null, "lastRequest" bigint not null);

create index "klerk_sessions_userId_idx" on "klerk_sessions" ("userId");

create index "klerk_logins_userId_idx" on "klerk_logins" ("userId");

create index "klerk_verifications_identifier_idx" on "klerk_verifications" ("identifier");

create index "klerk_office_members_organizationId_idx" on "klerk_office_members" ("organizationId");

create index "klerk_office_members_userId_idx" on "klerk_office_members" ("userId");

create index "klerk_office_invitations_organizationId_idx" on "klerk_office_invitations" ("organizationId");

create index "klerk_office_invitations_email_idx" on "klerk_office_invitations" ("email");
