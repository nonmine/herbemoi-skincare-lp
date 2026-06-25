        -- FitLog: Prisma schema と同等のテーブル（初回のみ実行）
        -- Supabase Dashboard → SQL Editor → New query → 貼り付け → Run

        -- CreateTable
        CREATE TABLE "User" (
            "id" TEXT NOT NULL,
            "name" TEXT,
            "email" TEXT NOT NULL,
            "image" TEXT,
            "age" INTEGER,
            "gender" TEXT,
            "height" DOUBLE PRECISION,
            "currentWeight" DOUBLE PRECISION,
            "targetWeight" DOUBLE PRECISION,
            "targetDeadline" TIMESTAMP(3),
            "activityLevel" TEXT,
            "dietPurpose" TEXT,
            "coachTone" TEXT NOT NULL DEFAULT 'gentle',
            "isAdmin" BOOLEAN NOT NULL DEFAULT false,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP(3) NOT NULL,

            CONSTRAINT "User_pkey" PRIMARY KEY ("id")
        );

        -- CreateTable
        CREATE TABLE "WeightRecord" (
            "id" TEXT NOT NULL,
            "userId" TEXT NOT NULL,
            "weight" DOUBLE PRECISION NOT NULL,
            "bodyFatPercentage" DOUBLE PRECISION,
            "bmi" DOUBLE PRECISION,
            "recordDate" TIMESTAMP(3) NOT NULL,
            "memo" TEXT,
            "sleepHours" DOUBLE PRECISION,
            "mealMemo" TEXT,
            "exerciseMemo" TEXT,
            "condition" TEXT,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP(3) NOT NULL,

            CONSTRAINT "WeightRecord_pkey" PRIMARY KEY ("id")
        );

        -- CreateTable
        CREATE TABLE "Subscription" (
            "id" TEXT NOT NULL,
            "userId" TEXT NOT NULL,
            "stripeCustomerId" TEXT,
            "stripeSubscriptionId" TEXT,
            "planType" TEXT,
            "status" TEXT NOT NULL DEFAULT 'inactive',
            "currentPeriodStart" TIMESTAMP(3),
            "currentPeriodEnd" TIMESTAMP(3),
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP(3) NOT NULL,

            CONSTRAINT "Subscription_pkey" PRIMARY KEY ("id")
        );

        -- CreateTable
        CREATE TABLE "AiChat" (
            "id" TEXT NOT NULL,
            "userId" TEXT NOT NULL,
            "message" TEXT NOT NULL,
            "aiResponse" TEXT NOT NULL,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

            CONSTRAINT "AiChat_pkey" PRIMARY KEY ("id")
        );

        -- CreateTable
        CREATE TABLE "AiReport" (
            "id" TEXT NOT NULL,
            "userId" TEXT NOT NULL,
            "reportType" TEXT NOT NULL,
            "content" TEXT NOT NULL,
            "startDate" TIMESTAMP(3) NOT NULL,
            "endDate" TIMESTAMP(3) NOT NULL,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

            CONSTRAINT "AiReport_pkey" PRIMARY KEY ("id")
        );

        -- CreateTable
        CREATE TABLE "CoachMessage" (
            "id" TEXT NOT NULL,
            "userId" TEXT NOT NULL,
            "type" TEXT NOT NULL,
            "content" TEXT NOT NULL,
            "read" BOOLEAN NOT NULL DEFAULT false,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

            CONSTRAINT "CoachMessage_pkey" PRIMARY KEY ("id")
        );

        -- CreateTable
        CREATE TABLE "Notification" (
            "id" TEXT NOT NULL,
            "userId" TEXT NOT NULL,
            "type" TEXT NOT NULL,
            "title" TEXT NOT NULL,
            "body" TEXT NOT NULL,
            "read" BOOLEAN NOT NULL DEFAULT false,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

            CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
        );

        -- CreateIndex
        CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

        -- CreateIndex
        CREATE INDEX "WeightRecord_userId_recordDate_idx" ON "WeightRecord"("userId", "recordDate");

        -- CreateIndex
        CREATE UNIQUE INDEX "Subscription_userId_key" ON "Subscription"("userId");

        -- CreateIndex
        CREATE UNIQUE INDEX "Subscription_stripeCustomerId_key" ON "Subscription"("stripeCustomerId");

        -- CreateIndex
        CREATE UNIQUE INDEX "Subscription_stripeSubscriptionId_key" ON "Subscription"("stripeSubscriptionId");

        -- CreateIndex
        CREATE INDEX "AiChat_userId_createdAt_idx" ON "AiChat"("userId", "createdAt");

        -- CreateIndex
        CREATE INDEX "AiReport_userId_reportType_idx" ON "AiReport"("userId", "reportType");

        -- CreateIndex
        CREATE INDEX "CoachMessage_userId_createdAt_idx" ON "CoachMessage"("userId", "createdAt");

        -- CreateIndex
        CREATE INDEX "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt");

        -- AddForeignKey
        ALTER TABLE "WeightRecord" ADD CONSTRAINT "WeightRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

        -- AddForeignKey
        ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

        -- AddForeignKey
        ALTER TABLE "AiChat" ADD CONSTRAINT "AiChat_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

        -- AddForeignKey
        ALTER TABLE "AiReport" ADD CONSTRAINT "AiReport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

        -- AddForeignKey
        ALTER TABLE "CoachMessage" ADD CONSTRAINT "CoachMessage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

        -- AddForeignKey
        ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
