# 🚀 CI/CD Pipeline Configuration for Clinic SaaS

ฉันจะสร้าง CI/CD pipeline configuration ที่ครอบคลุมสำหรับโปรเจ็กต์ Clinic SaaS ครับ

## 1. GitHub Actions Workflows

### 1.1 Main CI Pipeline

```yaml
# .github/workflows/ci.yml
name: CI Pipeline

on:
  push:
    branches: [main, develop, 'feature/**']
  pull_request:
    branches: [main, develop]
  workflow_dispatch:

env:
  NODE_VERSION: '20.x'
  PNPM_VERSION: '8.15.0'
  REGISTRY: ghcr.io
  IMAGE_NAME: ${{ github.repository }}

jobs:
  # Job 1: Code Quality Checks
  code-quality:
    name: Code Quality & Linting
    runs-on: ubuntu-latest
    timeout-minutes: 10
    
    steps:
      - name: Checkout code
        uses: actions/checkout@v4
        with:
          fetch-depth: 0
      
      - name: Setup pnpm
        uses: pnpm/action-setup@v2
        with:
          version: ${{ env.PNPM_VERSION }}
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'pnpm'
      
      - name: Install dependencies
        run: pnpm install --frozen-lockfile
      
      - name: Run ESLint
        run: pnpm lint
        continue-on-error: false
      
      - name: Run Prettier check
        run: pnpm format:check
      
      - name: TypeScript type check
        run: pnpm type-check
      
      - name: Check for circular dependencies
        run: pnpm madge --circular --extensions ts,tsx apps/
      
      - name: Commit lint (PR only)
        if: github.event_name == 'pull_request'
        run: |
          pnpm commitlint \
            --from ${{ github.event.pull_request.base.sha }} \
            --to ${{ github.event.pull_request.head.sha }}

  # Job 2: Unit Tests
  unit-tests:
    name: Unit Tests
    runs-on: ubuntu-latest
    timeout-minutes: 15
    needs: code-quality
    
    strategy:
      matrix:
        workspace: [api, web, mobile]
    
    steps:
      - name: Checkout code
        uses: actions/checkout@v4
      
      - name: Setup pnpm
        uses: pnpm/action-setup@v2
        with:
          version: ${{ env.PNPM_VERSION }}
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'pnpm'
      
      - name: Install dependencies
        run: pnpm install --frozen-lockfile
      
      - name: Run unit tests
        run: pnpm --filter @clinic-saas/${{ matrix.workspace }} test:unit --coverage
      
      - name: Upload coverage to Codecov
        uses: codecov/codecov-action@v4
        with:
          token: ${{ secrets.CODECOV_TOKEN }}
          files: ./apps/${{ matrix.workspace }}/coverage/coverage-final.json
          flags: ${{ matrix.workspace }}
          name: ${{ matrix.workspace }}-coverage
      
      - name: Coverage threshold check
        run: |
          COVERAGE=$(jq '.total.lines.pct' apps/${{ matrix.workspace }}/coverage/coverage-summary.json)
          echo "Coverage: $COVERAGE%"
          if (( $(echo "$COVERAGE < 80" | bc -l) )); then
            echo "❌ Coverage below 80% threshold"
            exit 1
          fi

  # Job 3: Integration Tests
  integration-tests:
    name: Integration Tests (API)
    runs-on: ubuntu-latest
    timeout-minutes: 20
    needs: unit-tests
    
    services:
      postgres:
        image: postgres:15-alpine
        env:
          POSTGRES_DB: clinic_saas_test
          POSTGRES_USER: postgres
          POSTGRES_PASSWORD: postgres
        ports:
          - 5432:5432
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
      
      redis:
        image: redis:7-alpine
        ports:
          - 6379:6379
        options: >-
          --health-cmd "redis-cli ping"
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
    
    steps:
      - name: Checkout code
        uses: actions/checkout@v4
      
      - name: Setup pnpm
        uses: pnpm/action-setup@v2
        with:
          version: ${{ env.PNPM_VERSION }}
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'pnpm'
      
      - name: Install dependencies
        run: pnpm install --frozen-lockfile
      
      - name: Run database migrations
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/clinic_saas_test
        run: |
          pnpm --filter @clinic-saas/api prisma migrate deploy
          pnpm --filter @clinic-saas/api prisma db seed
      
      - name: Run integration tests
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/clinic_saas_test
          REDIS_URL: redis://localhost:6379
          JWT_SECRET: test-secret-key
        run: pnpm --filter @clinic-saas/api test:integration
      
      - name: Upload test results
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: integration-test-results
          path: apps/api/test-results/

  # Job 4: E2E Tests
  e2e-tests:
    name: E2E Tests (Playwright)
    runs-on: ubuntu-latest
    timeout-minutes: 30
    needs: integration-tests
    if: github.event_name == 'pull_request' || github.ref == 'refs/heads/main'
    
    steps:
      - name: Checkout code
        uses: actions/checkout@v4
      
      - name: Setup pnpm
        uses: pnpm/action-setup@v2
        with:
          version: ${{ env.PNPM_VERSION }}
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'pnpm'
      
      - name: Install dependencies
        run: pnpm install --frozen-lockfile
      
      - name: Install Playwright browsers
        run: pnpm --filter @clinic-saas/web exec playwright install --with-deps
      
      - name: Start services
        run: |
          docker compose -f docker-compose.test.yml up -d
          sleep 10
      
      - name: Run E2E tests
        run: pnpm --filter @clinic-saas/web test:e2e
      
      - name: Upload Playwright report
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: playwright-report
          path: apps/web/playwright-report/
          retention-days: 7
      
      - name: Stop services
        if: always()
        run: docker compose -f docker-compose.test.yml down

  # Job 5: Security Scanning
  security-scan:
    name: Security Scanning
    runs-on: ubuntu-latest
    timeout-minutes: 15
    needs: code-quality
    
    steps:
      - name: Checkout code
        uses: actions/checkout@v4
      
      - name: Run Snyk security scan
        uses: snyk/actions/node@master
        env:
          SNYK_TOKEN: ${{ secrets.SNYK_TOKEN }}
        with:
          args: --severity-threshold=high --fail-on=upgradable
      
      - name: Run npm audit
        run: pnpm audit --audit-level=high
        continue-on-error: true
      
      - name: OWASP Dependency Check
        uses: dependency-check/Dependency-Check_Action@main
        with:
          project: 'clinic-saas'
          path: '.'
          format: 'JSON'
      
      - name: Upload dependency check results
        uses: actions/upload-artifact@v4
        with:
          name: dependency-check-report
          path: reports/

  # Job 6: Build Docker Images
  build-images:
    name: Build Docker Images
    runs-on: ubuntu-latest
    timeout-minutes: 20
    needs: [unit-tests, security-scan]
    if: github.ref == 'refs/heads/main' || github.ref == 'refs/heads/develop'
    
    strategy:
      matrix:
        service: [api, web, mobile-api]
    
    steps:
      - name: Checkout code
        uses: actions/checkout@v4
      
      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3
      
      - name: Log in to Container Registry
        uses: docker/login-action@v3
        with:
          registry: ${{ env.REGISTRY }}
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      
      - name: Extract metadata
        id: meta
        uses: docker/metadata-action@v5
        with:
          images: ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}/${{ matrix.service }}
          tags: |
            type=ref,event=branch
            type=sha,prefix={{branch}}-
            type=semver,pattern={{version}}
            type=raw,value=latest,enable=${{ github.ref == 'refs/heads/main' }}
      
      - name: Build and push Docker image
        uses: docker/build-push-action@v5
        with:
          context: .
          file: ./apps/${{ matrix.service }}/Dockerfile
          push: true
          tags: ${{ steps.meta.outputs.tags }}
          labels: ${{ steps.meta.outputs.labels }}
          cache-from: type=gha
          cache-to: type=gha,mode=max
          build-args: |
            NODE_ENV=production
            BUILD_DATE=${{ github.event.head_commit.timestamp }}
            VCS_REF=${{ github.sha }}

  # Job 7: Deploy to Staging
  deploy-staging:
    name: Deploy to Staging
    runs-on: ubuntu-latest
    timeout-minutes: 15
    needs: [integration-tests, build-images]
    if: github.ref == 'refs/heads/develop'
    environment:
      name: staging
      url: https://staging.clinic-saas.com
    
    steps:
      - name: Checkout code
        uses: actions/checkout@v4
      
      - name: Setup Google Cloud SDK
        uses: google-github-actions/setup-gcloud@v2
        with:
          service_account_key: ${{ secrets.GCP_SA_KEY_STAGING }}
          project_id: ${{ secrets.GCP_PROJECT_ID_STAGING }}
      
      - name: Install gke-gcloud-auth-plugin
        run: gcloud components install gke-gcloud-auth-plugin
      
      - name: Get GKE credentials
        run: |
          gcloud container clusters get-credentials clinic-saas-staging \
            --region asia-southeast1 \
            --project ${{ secrets.GCP_PROJECT_ID_STAGING }}
      
      - name: Install Helm
        uses: azure/setup-helm@v3
        with:
          version: '3.13.0'
      
      - name: Deploy with Helm
        run: |
          helm upgrade --install clinic-saas ./helm/clinic-saas \
            --namespace staging \
            --create-namespace \
            --set image.tag=${{ github.sha }} \
            --set environment=staging \
            --set ingress.host=staging.clinic-saas.com \
            --values ./helm/clinic-saas/values-staging.yaml \
            --wait \
            --timeout 10m
      
      - name: Run smoke tests
        run: |
          kubectl wait --for=condition=ready pod \
            -l app=clinic-saas-api \
            -n staging \
            --timeout=300s
          
          curl -f https://staging.clinic-saas.com/api/health || exit 1
      
      - name: Notify deployment
        uses: 8398a7/action-slack@v3
        with:
          status: ${{ job.status }}
          text: 'Staging deployment completed'
          webhook_url: ${{ secrets.SLACK_WEBHOOK }}
        if: always()

  # Job 8: Deploy to Production
  deploy-production:
    name: Deploy to Production
    runs-on: ubuntu-latest
    timeout-minutes: 20
    needs: [e2e-tests, build-images]
    if: github.ref == 'refs/heads/main'
    environment:
      name: production
      url: https://app.clinic-saas.com
    
    steps:
      - name: Checkout code
        uses: actions/checkout@v4
      
      - name: Setup Google Cloud SDK
        uses: google-github-actions/setup-gcloud@v2
        with:
          service_account_key: ${{ secrets.GCP_SA_KEY_PRODUCTION }}
          project_id: ${{ secrets.GCP_PROJECT_ID_PRODUCTION }}
      
      - name: Install gke-gcloud-auth-plugin
        run: gcloud components install gke-gcloud-auth-plugin
      
      - name: Get GKE credentials
        run: |
          gcloud container clusters get-credentials clinic-saas-production \
            --region asia-southeast1 \
            --project ${{ secrets.GCP_PROJECT_ID_PRODUCTION }}
      
      - name: Install Helm
        uses: azure/setup-helm@v3
        with:
          version: '3.13.0'
      
      - name: Create database backup
        run: |
          gcloud sql backups create \
            --instance=clinic-saas-db-prod \
            --project=${{ secrets.GCP_PROJECT_ID_PRODUCTION }}
      
      - name: Deploy with Helm (Blue-Green)
        run: |
          # Deploy to green slot
          helm upgrade --install clinic-saas-green ./helm/clinic-saas \
            --namespace production \
            --create-namespace \
            --set image.tag=${{ github.sha }} \
            --set environment=production \
            --set ingress.host=app.clinic-saas.com \
            --set deployment.slot=green \
            --values ./helm/clinic-saas/values-production.yaml \
            --wait \
            --timeout 15m
      
      - name: Run production smoke tests
        run: |
          kubectl wait --for=condition=ready pod \
            -l app=clinic-saas-api,slot=green \
            -n production \
            --timeout=600s
          
          # Test green deployment
          GREEN_IP=$(kubectl get svc clinic-saas-api-green -n production -o jsonpath='{.status.loadBalancer.ingress[0].ip}')
          curl -f http://$GREEN_IP/api/health || exit 1
      
      - name: Switch traffic to green
        run: |
          kubectl patch service clinic-saas-api \
            -n production \
            -p '{"spec":{"selector":{"slot":"green"}}}'
      
      - name: Verify production traffic
        run: |
          sleep 30
          curl -f https://app.clinic-saas.com/api/health || exit 1
      
      - name: Cleanup old deployment
        run: |
          helm uninstall clinic-saas-blue -n production --wait || true
      
      - name: Create GitHub release
        uses: actions/create-release@v1
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
        with:
          tag_name: v${{ github.run_number }}
          release_name: Release v${{ github.run_number }}
          body: |
            Deployed to production
            Commit: ${{ github.sha }}
            Author: ${{ github.actor }}
      
      - name: Notify deployment
        uses: 8398a7/action-slack@v3
        with:
          status: ${{ job.status }}
          text: '🚀 Production deployment completed'
          webhook_url: ${{ secrets.SLACK_WEBHOOK }}
        if: always()
```

### 1.2 Database Migration Pipeline

```yaml
# .github/workflows/database-migration.yml
name: Database Migration

on:
  push:
    paths:
      - 'apps/api/prisma/migrations/**'
    branches: [main, develop]
  workflow_dispatch:
    inputs:
      environment:
        description: 'Target environment'
        required: true
        type: choice
        options:
          - staging
          - production

jobs:
  validate-migration:
    name: Validate Migration
    runs-on: ubuntu-latest
    
    steps:
      - name: Checkout code
        uses: actions/checkout@v4
      
      - name: Setup pnpm
        uses: pnpm/action-setup@v2
        with:
          version: '8.15.0'
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20.x'
          cache: 'pnpm'
      
      - name: Install dependencies
        run: pnpm install --frozen-lockfile
      
      - name: Validate Prisma schema
        run: pnpm --filter @clinic-saas/api prisma validate
      
      - name: Check migration status
        run: pnpm --filter @clinic-saas/api prisma migrate diff \
          --from-schema-datamodel apps/api/prisma/schema.prisma \
          --to-schema-datasource apps/api/prisma/schema.prisma \
          --script

  run-migration-staging:
    name: Run Migration (Staging)
    runs-on: ubuntu-latest
    needs: validate-migration
    if: github.ref == 'refs/heads/develop' || github.event.inputs.environment == 'staging'
    environment: staging-db
    
    steps:
      - name: Checkout code
        uses: actions/checkout@v4
      
      - name: Setup Cloud SQL Proxy
        run: |
          wget https://dl.google.com/cloudsql/cloud_sql_proxy.linux.amd64 -O cloud_sql_proxy
          chmod +x cloud_sql_proxy
          ./cloud_sql_proxy -instances=${{ secrets.GCP_SQL_INSTANCE_STAGING }}=tcp:5432 &
          sleep 5
      
      - name: Setup pnpm
        uses: pnpm/action-setup@v2
        with:
          version: '8.15.0'
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20.x'
          cache: 'pnpm'
      
      - name: Install dependencies
        run: pnpm install --frozen-lockfile
      
      - name: Create backup
        run: |
          TIMESTAMP=$(date +%Y%m%d_%H%M%S)
          pg_dump ${{ secrets.DATABASE_URL_STAGING }} > backup_staging_${TIMESTAMP}.sql
      
      - name: Run migrations
        env:
          DATABASE_URL: ${{ secrets.DATABASE_URL_STAGING }}
        run: pnpm --filter @clinic-saas/api prisma migrate deploy
      
      - name: Upload backup
        uses: actions/upload-artifact@v4
        with:
          name: db-backup-staging
          path: backup_staging_*.sql
          retention-days: 30

  run-migration-production:
    name: Run Migration (Production)
    runs-on: ubuntu-latest
    needs: validate-migration
    if: github.ref == 'refs/heads/main' || github.event.inputs.environment == 'production'
    environment: production-db
    
    steps:
      - name: Checkout code
        uses: actions/checkout@v4
      
      - name: Setup Cloud SQL Proxy
        run: |
          wget https://dl.google.com/cloudsql/cloud_sql_proxy.linux.amd64 -O cloud_sql_proxy
          chmod +x cloud_sql_proxy
          ./cloud_sql_proxy -instances=${{ secrets.GCP_SQL_INSTANCE_PRODUCTION }}=tcp:5432 &
          sleep 5
      
      - name: Setup pnpm
        uses: pnpm/action-setup@v2
        with:
          version: '8.15.0'
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20.x'
          cache: 'pnpm'
      
      - name: Install dependencies
        run: pnpm install --frozen-lockfile
      
      - name: Create automated backup
        run: |
          gcloud sql backups create \
            --instance=clinic-saas-db-prod \
            --project=${{ secrets.GCP_PROJECT_ID_PRODUCTION }}
      
      - name: Create manual backup
        run: |
          TIMESTAMP=$(date +%Y%m%d_%H%M%S)
          pg_dump ${{ secrets.DATABASE_URL_PRODUCTION }} > backup_production_${TIMESTAMP}.sql
      
      - name: Dry-run migration
        env:
          DATABASE_URL: ${{ secrets.DATABASE_URL_PRODUCTION }}
        run: |
          pnpm --filter @clinic-saas/api prisma migrate diff \
            --from-schema-datasource apps/api/prisma/schema.prisma \
            --to-migrations apps/api/prisma/migrations \
            --script > migration-preview.sql
          cat migration-preview.sql
      
      - name: Wait for approval
        uses: trstringer/manual-approval@v1
        with:
          secret: ${{ github.TOKEN }}
          approvers: team-leads
          minimum-approvals: 2
          issue-title: "Approve production database migration"
          issue-body: "Please review the migration preview and approve"
      
      - name: Run migrations
        env:
          DATABASE_URL: ${{ secrets.DATABASE_URL_PRODUCTION }}
        run: pnpm --filter @clinic-saas/api prisma migrate deploy
      
      - name: Upload backups to GCS
        run: |
          gsutil cp backup_production_*.sql \
            gs://${{ secrets.GCS_BACKUP_BUCKET }}/db-backups/
      
      - name: Notify migration completion
        uses: 8398a7/action-slack@v3
        with:
          status: ${{ job.status }}
          text: '✅ Production database migration completed'
          webhook_url: ${{ secrets.SLACK_WEBHOOK }}
        if: always()
```

### 1.3 Mobile App Release Pipeline

```yaml
# .github/workflows/mobile-release.yml
name: Mobile App Release

on:
  push:
    tags:
      - 'mobile-v*'
  workflow_dispatch:
    inputs:
      platform:
        description: 'Platform to build'
        required: true
        type: choice
        options:
          - ios
          - android
          - both

jobs:
  build-android:
    name: Build Android APK/AAB
    runs-on: ubuntu-latest
    if: |
      github.event.inputs.platform == 'android' || 
      github.event.inputs.platform == 'both' ||
      startsWith(github.ref, 'refs/tags/mobile-v')
    
    steps:
      - name: Checkout code
        uses: actions/checkout@v4
      
      - name: Setup Java
        uses: actions/setup-java@v4
        with:
          distribution: 'zulu'
          java-version: '17'
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20.x'
      
      - name: Install dependencies
        run: |
          cd apps/mobile
          npm install
      
      - name: Setup Android SDK
        uses: android-actions/setup-android@v3
      
      - name: Decode keystore
        run: |
          echo "${{ secrets.ANDROID_KEYSTORE_BASE64 }}" | base64 -d > apps/mobile/android/app/release.keystore
      
      - name: Build Android Release
        env:
          ANDROID_KEYSTORE_PASSWORD: ${{ secrets.ANDROID_KEYSTORE_PASSWORD }}
          ANDROID_KEY_ALIAS: ${{ secrets.ANDROID_KEY_ALIAS }}
          ANDROID_KEY_PASSWORD: ${{ secrets.ANDROID_KEY_PASSWORD }}
        run: |
          cd apps/mobile/android
          ./gradlew bundleRelease assembleRelease
      
      - name: Upload to Play Store (Internal)
        uses: r0adkll/upload-google-play@v1
        with:
          serviceAccountJsonPlainText: ${{ secrets.GOOGLE_PLAY_SERVICE_ACCOUNT }}
          packageName: com.clinicsaas.app
          releaseFiles: apps/mobile/android/app/build/outputs/bundle/release/*.aab
          track: internal
          status: completed
      
      - name: Upload artifacts
        uses: actions/upload-artifact@v4
        with:
          name: android-build
          path: |
            apps/mobile/android/app/build/outputs/apk/release/*.apk
            apps/mobile/android/app/build/outputs/bundle/release/*.aab

  build-ios:
    name: Build iOS IPA
    runs-on: macos-latest
    if: |
      github.event.inputs.platform == 'ios' || 
      github.event.inputs.platform == 'both' ||
      startsWith(github.ref, 'refs/tags/mobile-v')
    
    steps:
      - name: Checkout code
        uses: actions/checkout@v4
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20.x'
      
      - name: Install dependencies
        run: |
          cd apps/mobile
          npm install
          cd ios && pod install
      
      - name: Setup Xcode
        uses: maxim-lobanov/setup-xcode@v1
        with:
          xcode-version: '15.2'
      
      - name: Import certificates
        env:
          CERTIFICATES_P12: ${{ secrets.IOS_CERTIFICATES_P12 }}
          CERTIFICATE_PASSWORD: ${{ secrets.IOS_CERTIFICATE_PASSWORD }}
        run: |
          echo "$CERTIFICATES_P12" | base64 -d > certificates.p12
          security create-keychain -p actions temp.keychain
          security import certificates.p12 -k temp.keychain -P "$CERTIFICATE_PASSWORD" -T /usr/bin/codesign
          security set-key-partition-list -S apple-tool:,apple:,codesign: -s -k actions temp.keychain
      
      - name: Download provisioning profile
        env:
          PROVISIONING_PROFILE: ${{ secrets.IOS_PROVISIONING_PROFILE }}
        run: |
          echo "$PROVISIONING_PROFILE" | base64 -d > profile.mobileprovision
          mkdir -p ~/Library/MobileDevice/Provisioning\ Profiles
          cp profile.mobileprovision ~/Library/MobileDevice/Provisioning\ Profiles/
      
      - name: Build iOS Release
        run: |
          cd apps/mobile/ios
          xcodebuild -workspace ClinicSaaS.xcworkspace \
            -scheme ClinicSaaS \
            -configuration Release \
            -archivePath build/ClinicSaaS.xcarchive \
            archive
          
          xcodebuild -exportArchive \
            -archivePath build/ClinicSaaS.xcarchive \
            -exportPath build \
            -exportOptionsPlist ExportOptions.plist
      
      - name: Upload to TestFlight
        env:
          APP_STORE_CONNECT_API_KEY: ${{ secrets.APP_STORE_CONNECT_API_KEY }}
        run: |
          xcrun altool --upload-app \
            --type ios \
            --file apps/mobile/ios/build/ClinicSaaS.ipa \
            --apiKey ${{ secrets.APP_STORE_CONNECT_KEY_ID }} \
            --apiIssuer ${{ secrets.APP_STORE_CONNECT_ISSUER_ID }}
      
      - name: Upload artifacts
        uses: actions/upload-artifact@v4
        with:
          name: ios-build
          path: apps/mobile/ios/build/*.ipa
```

## 2. Dockerfile Configurations

### 2.1 API Service Dockerfile

```dockerfile
# apps/api/Dockerfile
# Stage 1: Dependencies
FROM node:20-alpine AS deps
RUN apk add --no-cache libc6-compat python3 make g++
WORKDIR /app

# Install pnpm
RUN npm install -g pnpm@8.15.0

# Copy package files
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json ./apps/api/
COPY packages/*/package.json ./packages/*/

# Install dependencies
RUN pnpm install --frozen-lockfile --prod=false

# Stage 2: Builder
FROM node:20-alpine AS builder
WORKDIR /app

RUN npm install -g pnpm@8.15.0

# Copy dependencies
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps ./apps
COPY --from=deps /app/packages ./packages

# Copy source code
COPY apps/api ./apps/api
COPY packages ./packages
COPY tsconfig.json ./
COPY turbo.json ./

# Generate Prisma Client
RUN cd apps/api && pnpm prisma generate

# Build application
RUN pnpm --filter @clinic-saas/api build

# Stage 3: Production
FROM node:20-alpine AS runner
WORKDIR /app

# Install runtime dependencies
RUN apk add --no-cache \
    dumb-init \
    curl \
    && npm install -g pnpm@8.15.0

# Create non-root user
RUN addgroup -g 1001 nodejs && adduser -S -u 1001 nestjs

# Copy built application
COPY --from=builder --chown=nestjs:nodejs /app/apps/api/dist ./dist
COPY --from=builder --chown=nestjs:nodejs /app/apps/api/node_modules ./node_modules
COPY --from=builder --chown=nestjs:nodejs /app/apps/api/prisma ./prisma

# Set environment
ENV NODE_ENV=production
ENV PORT=3000

USER nestjs
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD curl -f http://localhost:3000/api/health || exit 1

# Run with dumb-init
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/main.js"]
```

### 2.2 Web App Dockerfile

```dockerfile
# apps/web/Dockerfile
# Stage 1: Dependencies
FROM node:20-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

RUN npm install -g pnpm@8.15.0

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json ./apps/web/
COPY packages/*/package.json ./packages/*/

RUN pnpm install --frozen-lockfile

# Stage 2: Builder
FROM node:20-alpine AS builder
WORKDIR /app

RUN npm install -g pnpm@8.15.0

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps ./apps
COPY --from=deps /app/packages ./packages

COPY apps/web ./apps/web
COPY packages ./packages
COPY tsconfig.json ./
COPY turbo.json ./

# Build arguments
ARG VITE_API_URL
ARG VITE_APP_VERSION

ENV VITE_API_URL=$VITE_API_URL
ENV VITE_APP_VERSION=$VITE_APP_VERSION

# Build application
RUN pnpm --filter @clinic-saas/web build

# Stage 3: Nginx Runner
FROM nginx:alpine AS runner

# Copy custom nginx config
COPY apps/web/nginx.conf /etc/nginx/nginx.conf

# Copy built files
COPY --from=builder /app/apps/web/dist /usr/share/nginx/html

# Add healthcheck
RUN apk add --no-cache curl
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:80/ || exit 1

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

## 3. Docker Compose for Development

```yaml
# docker-compose.yml
version: '3.9'

services:
  postgres:
    image: postgres:15-alpine
    container_name: clinic-saas-postgres
    environment:
      POSTGRES_DB: clinic_saas_dev
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
    ports:
      - '5432:5432'
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./scripts/init-db.sql:/docker-entrypoint-initdb.d/init.sql
    healthcheck:
      test: ['CMD-SHELL', 'pg_isready -U postgres']
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - clinic-saas-network

  redis:
    image: redis:7-alpine
    container_name: clinic-saas-redis
    command: redis-server --appendonly yes
    ports:
      - '6379:6379'
    volumes:
      - redis_data:/data
    healthcheck:
      test: ['CMD', 'redis-cli', 'ping']
      interval: 10s
      timeout: 3s
      retries: 5
    networks:
      - clinic-saas-network

  rabbitmq:
    image: rabbitmq:3.12-management-alpine
    container_name: clinic-saas-rabbitmq
    environment:
      RABBITMQ_DEFAULT_USER: admin
      RABBITMQ_DEFAULT_PASS: admin123
    ports:
      - '5672:5672'
      - '15672:15672'
    volumes:
      - rabbitmq_data:/var/lib/rabbitmq
    healthcheck:
      test: ['CMD', 'rabbitmq-diagnostics', 'ping']
      interval: 30s
      timeout: 10s
      retries: 5
    networks:
      - clinic-saas-network

  elasticsearch:
    image: docker.elastic.co/elasticsearch/elasticsearch:8.11.0
    container_name: clinic-saas-elasticsearch
    environment:
      - discovery.type=single-node
      - xpack.security.enabled=false
      - 'ES_JAVA_OPTS=-Xms512m -Xmx512m'
    ports:
      - '9200:9200'
    volumes:
      - elasticsearch_data:/usr/share/elasticsearch/data
    healthcheck:
      test: ['CMD-SHELL', 'curl -f http://localhost:9200/_cluster/health || exit 1']
      interval: 30s
      timeout: 10s
      retries: 5
    networks:
      - clinic-saas-network

  api:
    build:
      context: .
      dockerfile: apps/api/Dockerfile
      target: development
    container_name: clinic-saas-api
    environment:
      NODE_ENV: development
      DATABASE_URL: postgresql://postgres:postgres@postgres:5432/clinic_saas_dev
      REDIS_URL: redis://redis:6379
      RABBITMQ_URL: amqp://admin:admin123@rabbitmq:5672
      JWT_SECRET: dev-secret-key-change-in-production
      PORT: 3000
    ports:
      - '3000:3000'
      - '9229:9229' # Debug port
    volumes:
      - ./apps/api:/app/apps/api
      - /app/apps/api/node_modules
      - /app/node_modules
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
      rabbitmq:
        condition: service_healthy
    command: pnpm --filter @clinic-saas/api start:dev
    networks:
      - clinic-saas-network

  web:
    build:
      context: .
      dockerfile: apps/web/Dockerfile
      target: development
    container_name: clinic-saas-web
    environment:
      VITE_API_URL: http://localhost:3000/api
    ports:
      - '5173:5173'
    volumes:
      - ./apps/web:/app/apps/web
      - /app/apps/web/node_modules
      - /app/node_modules
    depends_on:
      - api
    command: pnpm --filter @clinic-saas/web dev --host
    networks:
      - clinic-saas-network

volumes:
  postgres_data:
  redis_data:
  rabbitmq_data:
  elasticsearch_data:

networks:
  clinic-saas-network:
    driver: bridge
```

## 4. Kubernetes Helm Charts

### 4.1 Helm Values (Production)

```yaml
# helm/clinic-saas/values-production.yaml
global:
  environment: production
  domain: clinic-saas.com
  
replicaCount:
  api: 3
  web: 2
  worker: 2

image:
  registry: ghcr.io
  repository: your-org/clinic-saas
  pullPolicy: IfNotPresent
  tag: latest

resources:
  api:
    requests:
      memory: "512Mi"
      cpu: "500m"
    limits:
      memory: "1Gi"
      cpu: "1000m"
  
  web:
    requests:
      memory: "256Mi"
      cpu: "250m"
    limits:
      memory: "512Mi"
      cpu: "500m"

autoscaling:
  enabled: true
  api:
    minReplicas: 3
    maxReplicas: 10
    targetCPUUtilizationPercentage: 70
    targetMemoryUtilizationPercentage: 80
  
  web:
    minReplicas: 2
    maxReplicas: 5
    targetCPUUtilizationPercentage: 75

ingress:
  enabled: true
  className: nginx
  annotations:
    cert-manager.io/cluster-issuer: letsencrypt-prod
    nginx.ingress.kubernetes.io/rate-limit: "100"
    nginx.ingress.kubernetes.io/ssl-redirect: "true"
  
  hosts:
    - host: app.clinic-saas.com
      paths:
        - path: /
          pathType: Prefix
          service: web
        - path: /api
          pathType: Prefix
          service: api
  
  tls:
    - secretName: clinic-saas-tls
      hosts:
        - app.clinic-saas.com

database:
  type: cloudsql
  instance: clinic-saas-db-prod
  region: asia-southeast1
  
redis:
  enabled: true
  architecture: standalone
  auth:
    enabled: true
    existingSecret: redis-password
  master:
    resources:
      requests:
        memory: 256Mi
        cpu: 250m

monitoring:
  enabled: true
  datadog:
    apiKeyExistingSecret: datadog-api-key
    tags:
      - env:production
      - service:clinic-saas
  
  sentry:
    enabled: true
    dsnExistingSecret: sentry-dsn

backup:
  enabled: true
  schedule: "0 2 * * *" # Daily at 2 AM
  retention: 30
```

---
