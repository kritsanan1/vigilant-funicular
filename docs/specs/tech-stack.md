# 🏗️ Tech Stack & Architecture แนะนำสำหรับ Clinic Management SaaS

ผมจะแนะนำ Tech Stack ที่ **Modern, Scalable, และ Cost-effective** พร้อม Architecture Diagram ที่ชัดเจนครับ

---

## 🎯 **ARCHITECTURE PHILOSOPHY**

### **Core Principles:**
1. ✅ **Microservices-Ready**: เริ่มจาก Modular Monolith → แยกเป็น Microservices ตามความจำเป็น
2. ✅ **Cloud-Native**: Deploy บน Cloud (GCP/AWS) ตั้งแต่วันแรก
3. ✅ **API-First**: RESTful API + GraphQL สำหรับ Complex queries
4. ✅ **Multi-Tenancy**: Schema per Tenant (ข้อมูลแยกตาม clinic)
5. ✅ **Security by Design**: PDPA compliant, Encrypted, Auditable
6. ✅ **Mobile-First**: Responsive Web + Native Apps
7. ✅ **AI-Ready**: Separate AI/ML service layer

---

## 📊 **SYSTEM ARCHITECTURE DIAGRAM**

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         CLIENT LAYER (Presentation)                      │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌────────────┐ │
│  │   Web App    │  │  iOS App     │  │ Android App  │  │  iPad App  │ │
│  │              │  │              │  │              │  │            │ │
│  │  React 18    │  │ React Native │  │ React Native │  │   React    │ │
│  │  TypeScript  │  │              │  │              │  │ TypeScript │ │
│  │  Redux       │  │              │  │              │  │            │ │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘  └─────┬──────┘ │
│         │                 │                  │                 │        │
│         └─────────────────┴──────────────────┴─────────────────┘        │
│                                    ↓                                     │
└─────────────────────────────────────────────────────────────────────────┘
                                    ↓ HTTPS
┌─────────────────────────────────────────────────────────────────────────┐
│                         CDN & EDGE LAYER                                 │
├─────────────────────────────────────────────────────────────────────────┤
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │  Cloudflare CDN                                                 │    │
│  │  • Static Assets Caching                                        │    │
│  │  • DDoS Protection                                              │    │
│  │  • SSL/TLS Termination                                          │    │
│  │  • Web Application Firewall (WAF)                               │    │
│  └────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────────┐
│                         API GATEWAY LAYER                                │
├─────────────────────────────────────────────────────────────────────────┤
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │  Kong API Gateway / AWS API Gateway                             │    │
│  │  ┌──────────────┐ ┌──────────────┐ ┌──────────────────────┐   │    │
│  │  │ Rate Limiting│ │ Auth (JWT)   │ │ Request Routing      │   │    │
│  │  └──────────────┘ └──────────────┘ └──────────────────────┘   │    │
│  │  ┌──────────────┐ ┌──────────────┐ ┌──────────────────────┐   │    │
│  │  │ API Versioning│ │ Logging      │ │ Analytics & Metrics  │   │    │
│  │  └──────────────┘ └──────────────┘ └──────────────────────┘   │    │
│  └────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────────┐
│                    APPLICATION LAYER (Backend Services)                  │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │              MODULAR MONOLITH (Initial) / NestJS                │    │
│  │                                                                  │    │
│  │  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐      │    │
│  │  │ Patient       │  │ Appointment   │  │ EMR/Clinical  │      │    │
│  │  │ Module        │  │ Module        │  │ Module        │      │    │
│  │  └───────────────┘  └───────────────┘  └───────────────┘      │    │
│  │                                                                  │    │
│  │  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐      │    │
│  │  │ Billing       │  │ Inventory     │  │ User/Auth     │      │    │
│  │  │ Module        │  │ Module        │  │ Module        │      │    │
│  │  └───────────────┘  └───────────────┘  └───────────────┘      │    │
│  │                                                                  │    │
│  │  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐      │    │
│  │  │ Notification  │  │ Analytics     │  │ Integration   │      │    │
│  │  │ Module        │  │ Module        │  │ Module        │      │    │
│  │  └───────────────┘  └───────────────┘  └───────────────┘      │    │
│  │                                                                  │    │
│  └────────────────────────────────────────────────────────────────┘    │
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │              AI/ML SERVICES (Python FastAPI)                    │    │
│  │                                                                  │    │
│  │  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐      │    │
│  │  │ Translation   │  │ Smart         │  │ Image         │      │    │
│  │  │ Service       │  │ Scheduling    │  │ Analysis      │      │    │
│  │  └───────────────┘  └───────────────┘  └───────────────┘      │    │
│  │                                                                  │    │
│  │  ┌───────────────┐  ┌───────────────┐                          │    │
│  │  │ Voice-to-Text │  │ Predictive    │                          │    │
│  │  │ Service       │  │ Analytics     │                          │    │
│  │  └───────────────┘  └───────────────┘                          │    │
│  └────────────────────────────────────────────────────────────────┘    │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────────┐
│                         DATA & CACHE LAYER                               │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌────────────────────┐  ┌────────────────────┐  ┌─────────────────┐  │
│  │ PostgreSQL 15      │  │ Redis 7            │  │ Elasticsearch 8 │  │
│  │ (Primary DB)       │  │ (Cache + Session)  │  │ (Search Engine) │  │
│  │                    │  │                    │  │                 │  │
│  │ • Multi-tenant     │  │ • Session store    │  │ • Patient search│  │
│  │ • Schema per tenant│  │ • API cache        │  │ • Full-text     │  │
│  │ • Encrypted at rest│  │ • Pub/Sub          │  │ • Thai analyzer │  │
│  │ • PITR backups     │  │ • Rate limit store │  │ • Fuzzy search  │  │
│  └────────────────────┘  └────────────────────┘  └─────────────────┘  │
│                                                                          │
│  ┌────────────────────┐  ┌────────────────────┐  ┌─────────────────┐  │
│  │ Google Cloud       │  │ RabbitMQ           │  │ MongoDB         │  │
│  │ Storage / AWS S3   │  │ (Message Queue)    │  │ (Audit Logs)    │  │
│  │                    │  │                    │  │                 │  │
│  │ • File storage     │  │ • Async jobs       │  │ • Immutable logs│  │
│  │ • Encrypted files  │  │ • Email queue      │  │ • 7 years       │  │
│  │ • CDN integration  │  │ • SMS queue        │  │ • Compliance    │  │
│  │ • Backup files     │  │ • Notification queue│ │                 │  │
│  └────────────────────┘  └────────────────────┘  └─────────────────┘  │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────────┐
│                    INFRASTRUCTURE & DEVOPS LAYER                         │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │  Google Cloud Platform (Thailand Region) / AWS Asia Pacific    │    │
│  │                                                                  │    │
│  │  ┌──────────────────────────────────────────────────────────┐  │    │
│  │  │  Kubernetes (GKE / EKS)                                   │  │    │
│  │  │  • Container Orchestration                                │  │    │
│  │  │  • Auto-scaling (HPA)                                     │  │    │
│  │  │  • Load Balancing                                         │  │    │
│  │  │  • Rolling updates (Zero downtime)                        │  │    │
│  │  └──────────────────────────────────────────────────────────┘  │    │
│  │                                                                  │    │
│  │  ┌──────────────────────────────────────────────────────────┐  │    │
│  │  │  Monitoring & Observability                               │  │    │
│  │  │  • Datadog / New Relic (APM)                              │  │    │
│  │  │  • Prometheus + Grafana (Metrics)                         │  │    │
│  │  │  • ELK Stack (Logs)                                       │  │    │
│  │  │  • Sentry (Error tracking)                                │  │    │
│  │  │  • PagerDuty (Alerting)                                   │  │    │
│  │  └──────────────────────────────────────────────────────────┘  │    │
│  └────────────────────────────────────────────────────────────────┘    │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────────┐
│                    EXTERNAL INTEGRATIONS                                 │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌────────────────┐ ┌────────────────┐ ┌────────────────┐             │
│  │ Payment        │ │ Communication  │ │ AI/ML Services │             │
│  │                │ │                │ │                │             │
│  │ • 2C2P         │ │ • Thai SMS API │ │ • Google Cloud │             │
│  │ • Omise        │ │ • LINE OA      │ │   Translation  │             │
│  │ • PromptPay QR │ │ • WhatsApp API │ │ • Google Speech│             │
│  │ • Stripe (Intl)│ │ • SendGrid     │ │ • OpenAI API   │             │
│  └────────────────┘ └────────────────┘ └────────────────┘             │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 💻 **DETAILED TECH STACK**

### **1. FRONTEND STACK**

#### **Web Application (Primary)**

```javascript
Core Framework:
├─ React 18 (Latest)
│  ├─ TypeScript 5.x (Type safety)
│  ├─ Vite (Build tool - faster than CRA)
│  └─ React Router v6 (Navigation)
│
State Management:
├─ Redux Toolkit (Global state)
│  ├─ RTK Query (API calls & caching)
│  └─ Redux Persist (Offline support)
│
UI Components:
├─ Ant Design 5.x (Primary UI library - Good for B2B SaaS)
│  ├─ 50+ components out-of-box
│  ├─ Thai language pack built-in
│  ├─ Customizable theme
│  └─ Enterprise-grade
│
OR
│
├─ Material-UI (MUI) v5 (Alternative)
│  ├─ Google Material Design
│  └─ Better for modern look
│
Styling:
├─ Tailwind CSS 3.x (Utility-first CSS)
│  └─ Faster development
│
Forms:
├─ React Hook Form (Performance)
│  └─ Yup / Zod (Validation)
│
Charts & Visualization:
├─ Recharts (React charts)
│  └─ ApexCharts (Advanced visualizations)
│
Date/Time:
├─ Day.js (Lightweight alternative to moment.js)
│  └─ Thai Buddhist calendar support
│
Internationalization:
├─ react-i18next (i18n)
│  ├─ Thai language
│  ├─ English
│  └─ Easy to add more
│
Rich Text Editor:
├─ Tiptap / Slate.js (for clinical notes)
│  └─ Customizable, extensible
│
Camera & Media:
├─ react-webcam (Photo capture)
│  └─ Browser-native camera access
│
PDF Generation:
├─ @react-pdf/renderer (Client-side PDF)
│  └─ jsPDF + html2canvas (Alternative)
│
PWA (Progressive Web App):
├─ Workbox (Service Workers)
│  ├─ Offline support
│  ├─ Background sync
│  └─ Push notifications
```

**Package.json Example:**
```json
{
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "typescript": "^5.5.4",
    "@reduxjs/toolkit": "^2.2.7",
    "react-redux": "^9.1.2",
    "react-router-dom": "^6.26.0",
    "antd": "^5.20.0",
    "tailwindcss": "^3.4.10",
    "react-hook-form": "^7.52.2",
    "zod": "^3.23.8",
    "recharts": "^2.12.7",
    "dayjs": "^1.11.13",
    "i18next": "^23.14.0",
    "react-i18next": "^15.0.1",
    "axios": "^1.7.5",
    "@tanstack/react-query": "^5.52.1"
  }
}
```

---

#### **Mobile Apps**

```javascript
Framework:
├─ React Native 0.74+ (Cross-platform)
│  ├─ TypeScript
│  ├─ Same codebase for iOS & Android
│  └─ 80%+ code sharing with Web
│
Navigation:
├─ React Navigation v6
│  └─ Native-like transitions
│
State Management:
├─ Redux Toolkit (Same as Web)
│  └─ RTK Query
│
UI Components:
├─ React Native Paper (Material Design)
│  └─ React Native Elements (Alternative)
│
Camera:
├─ react-native-camera / expo-camera
│  └─ Barcode scanning support
│
Offline Storage:
├─ WatermelonDB (Fast local database)
│  └─ SQLite under the hood
│
Push Notifications:
├─ Firebase Cloud Messaging (FCM)
│  └─ react-native-push-notification
│
Build & Deploy:
├─ EAS (Expo Application Services)
│  └─ Simplifies iOS/Android builds
```

**Note**: พิจารณาใช้ **Expo** (Managed workflow) สำหรับ MVP เพื่อความรวดเร็ว แล้วค่อย eject ถ้าต้องการ native modules เพิ่มเติม

---

### **2. BACKEND STACK**

#### **Primary Application Server**

```typescript
Language & Runtime:
├─ Node.js 20 LTS (JavaScript/TypeScript runtime)
│  └─ TypeScript 5.x (Type safety)
│
Framework:
├─ NestJS 10.x (Recommended - Enterprise-grade)
│  ├─ Built on Express (Familiar)
│  ├─ Modular architecture (Perfect for growth)
│  ├─ TypeScript first-class
│  ├─ Dependency Injection
│  ├─ Built-in testing utilities
│  └─ OpenAPI/Swagger auto-generation
│
OR
│
├─ Express.js + TypeScript (Lighter alternative)
│  └─ More manual setup, full control
│
API Patterns:
├─ RESTful API (Primary)
│  └─ Standard CRUD operations
│
├─ GraphQL (Optional - for complex queries)
│  └─ Apollo Server
│  └─ Better for mobile apps (reduce requests)
│
Authentication:
├─ Passport.js (Authentication middleware)
│  ├─ JWT strategy
│  ├─ OAuth 2.0 (Google, Facebook)
│  └─ Local strategy (Email/Password)
│
├─ bcrypt (Password hashing)
│  └─ Argon2 (Alternative - more secure)
│
Authorization:
├─ CASL (Authorization library)
│  └─ Role-based + Attribute-based access control
│
Validation:
├─ class-validator + class-transformer (NestJS)
│  └─ Zod (Alternative)
│
ORM (Object-Relational Mapping):
├─ Prisma 5.x (Recommended - Modern, type-safe)
│  ├─ TypeScript native
│  ├─ Auto-generated types
│  ├─ Migration tools
│  └─ Great DX (Developer Experience)
│
OR
│
├─ TypeORM (Alternative)
│  └─ NestJS has first-class support
│
File Upload:
├─ Multer (Multipart form data)
│  └─ Sharp.js (Image processing)
│
Task Queue:
├─ Bull (Redis-based queue)
│  ├─ Background jobs
│  ├─ Retry logic
│  └─ Job scheduling
│
Cron Jobs:
├─ node-cron / @nestjs/schedule
│  └─ Scheduled tasks (Reminders, Reports)
│
Email:
├─ Nodemailer
│  └─ SendGrid / AWS SES (Transactional emails)
│
SMS:
├─ Thai SMS providers (Direct API integration)
│  ├─ SMSGateway.me
│  ├─ ThaiSMS
│  └─ Twilio (International fallback)
│
Real-time:
├─ Socket.io (WebSockets)
│  ├─ Real-time appointment updates
│  ├─ Notifications
│  └─ Chat support
│
API Documentation:
├─ Swagger / OpenAPI (Auto-generated from NestJS)
│  └─ Postman collections
│
Testing:
├─ Jest (Unit & Integration tests)
│  └─ Supertest (API testing)
```

**NestJS Project Structure:**
```
src/
├── modules/
│   ├── patient/
│   │   ├── patient.controller.ts
│   │   ├── patient.service.ts
│   │   ├── patient.entity.ts
│   │   ├── dto/
│   │   └── patient.module.ts
│   ├── appointment/
│   ├── emr/
│   ├── billing/
│   ├── inventory/
│   ├── user/
│   ├── notification/
│   └── analytics/
├── common/
│   ├── decorators/
│   ├── filters/
│   ├── guards/
│   ├── interceptors/
│   └── pipes/
├── config/
├── database/
│   ├── migrations/
│   └── seeds/
├── app.module.ts
└── main.ts
```

---

#### **AI/ML Services Layer**

```python
Language:
├─ Python 3.11+
│
Framework:
├─ FastAPI (Async, fast, modern)
│  ├─ Automatic OpenAPI docs
│  ├─ Pydantic validation
│  └─ Async/await support
│
ML Libraries:
├─ scikit-learn (Traditional ML)
├─ TensorFlow / PyTorch (Deep Learning)
├─ spaCy (NLP - Natural Language Processing)
├─ Transformers (Hugging Face - Pre-trained models)
│
Computer Vision:
├─ OpenCV (Image processing)
├─ Pillow (PIL - Image manipulation)
│
AI APIs:
├─ Google Cloud AI Platform
│  ├─ Translation API
│  ├─ Speech-to-Text
│  └─ Natural Language API
│
├─ OpenAI API (GPT-4, Whisper)
│  └─ For advanced NLP tasks
│
Data Processing:
├─ Pandas (Data manipulation)
├─ NumPy (Numerical computing)
│
Deployment:
├─ Docker containers
└─ Separate from main app (Microservice)
```

**FastAPI Service Example:**
```python
# ai_service/main.py
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()

class TranslationRequest(BaseModel):
    text: str
    source_lang: str = "th"
    target_lang: str = "en"

@app.post("/translate")
async def translate(req: TranslationRequest):
    # Google Cloud Translation API
    result = translate_text(req.text, req.source_lang, req.target_lang)
    return {"translated_text": result}
```

---

### **3. DATABASE & STORAGE**

#### **Primary Database: PostgreSQL 15+**

```sql
Why PostgreSQL?
├─ ACID Compliant (Data integrity critical for healthcare)
├─ Rich data types (JSON, Arrays, Full-text search)
├─ Mature & stable (30+ years)
├─ Great performance (Handles millions of records)
├─ Open source & free
└─ HIPAA compliant (with proper configuration)

Managed Services:
├─ Google Cloud SQL for PostgreSQL (Recommended)
│  ├─ Automatic backups
│  ├─ High availability
│  ├─ Read replicas
│  └─ Data residency (Thailand region)
│
├─ AWS RDS for PostgreSQL (Alternative)
│  └─ Similar features
│
├─ Supabase (Managed PostgreSQL + extras)
│  ├─ Built-in API
│  ├─ Real-time subscriptions
│  └─ Authentication layer

Multi-Tenancy Strategy:
├─ Schema per Tenant (Recommended for MVP)
│  ├─ clinic_001 schema
│  ├─ clinic_002 schema
│  └─ clinic_003 schema
│  
│  Pros:
│  ✓ Strong data isolation
│  ✓ Easy backup per clinic
│  ✓ Regulatory compliance friendly
│  
│  Cons:
│  ✗ Schema limit (~10,000 clinics)
│  ✗ Migration complexity

Database Schema Examples:
CREATE SCHEMA clinic_001;

CREATE TABLE clinic_001.patients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  thai_name VARCHAR(255) NOT NULL,
  english_name VARCHAR(255),
  date_of_birth DATE,
  thai_id VARCHAR(13),
  phone VARCHAR(20),
  email VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_patients_phone ON clinic_001.patients(phone);
CREATE INDEX idx_patients_thai_id ON clinic_001.patients(thai_id);
```

**Prisma Schema Example:**
```prisma
// schema.prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model Patient {
  id            String   @id @default(uuid())
  thaiName      String   @map("thai_name")
  englishName   String?  @map("english_name")
  dateOfBirth   DateTime @map("date_of_birth")
  phone         String   @unique
  email         String?
  appointments  Appointment[]
  visits        Visit[]
  createdAt     DateTime @default(now()) @map("created_at")
  updatedAt     DateTime @updatedAt @map("updated_at")

  @@map("patients")
}

model Appointment {
  id          String   @id @default(uuid())
  patientId   String   @map("patient_id")
  patient     Patient  @relation(fields: [patientId], references: [id])
  providerId  String   @map("provider_id")
  startTime   DateTime @map("start_time")
  endTime     DateTime @map("end_time")
  status      AppointmentStatus
  notes       String?
  createdAt   DateTime @default(now()) @map("created_at")

  @@map("appointments")
}

enum AppointmentStatus {
  SCHEDULED
  CONFIRMED
  ARRIVED
  IN_PROGRESS
  COMPLETED
  CANCELLED
  NO_SHOW
}
```

---

#### **Caching Layer: Redis 7+**

```
Use Cases:
├─ Session storage (User login sessions)
├─ API response caching (Reduce DB load)
├─ Rate limiting (Prevent abuse)
├─ Real-time data (Queue positions)
└─ Pub/Sub (Real-time updates)

Managed Services:
├─ Google Cloud Memorystore (Recommended)
│  └─ Fully managed Redis
│
├─ AWS ElastiCache for Redis
│  └─ High availability
│
├─ Upstash (Serverless Redis)
│  └─ Pay-as-you-go pricing

Example Usage:
// Cache patient list for 5 minutes
await redis.setex(
  `clinic:${clinicId}:patients`, 
  300, 
  JSON.stringify(patients)
);

// Rate limiting
const key = `rate_limit:${userId}`;
const requests = await redis.incr(key);
if (requests === 1) {
  await redis.expire(key, 60); // 1 minute window
}
if (requests > 100) {
  throw new Error('Rate limit exceeded');
}
```

---

#### **Search Engine: Elasticsearch 8+**

```
Use Cases:
├─ Patient search (Fuzzy matching, Typo tolerance)
├─ Full-text search (Clinical notes)
├─ Thai language support (Custom analyzer)
└─ Autocomplete suggestions

Managed Services:
├─ Elastic Cloud (Official)
├─ AWS OpenSearch Service
└─ Bonsai (Heroku add-on)

Thai Language Configuration:
PUT /patients
{
  "settings": {
    "analysis": {
      "analyzer": {
        "thai_analyzer": {
          "tokenizer": "thai",
          "filter": ["lowercase"]
        }
      }
    }
  },
  "mappings": {
    "properties": {
      "thaiName": {
        "type": "text",
        "analyzer": "thai_analyzer"
      },
      "englishName": {
        "type": "text",
        "analyzer": "standard"
      },
      "phone": {
        "type": "keyword"
      }
    }
  }
}
```

---

#### **File Storage: Google Cloud Storage / AWS S3**

```
File Types:
├─ Patient photos (Profile pics)
├─ Before/After photos (Medical images)
├─ Documents (Lab results, Consent forms)
├─ Prescription PDFs
└─ System backups

Structure:
bucket-name/
├── clinics/
│   ├── clinic-001/
│   │   ├── patients/
│   │   │   ├── patient-uuid-1/
│   │   │   │   ├── profile.jpg
│   │   │   │   ├── before-2026-08-31.jpg
│   │   │   │   └── after-2026-09-30.jpg
│   │   └── documents/
│   │       └── consent-form-123.pdf

Security:
├─ Signed URLs (Temporary access, 1 hour expiry)
├─ Bucket-level encryption (AES-256)
├─ IAM policies (Least privilege)
└─ Lifecycle policies (Auto-delete old files)

CDN:
├─ Cloudflare CDN (Image optimization)
│  ├─ Auto WebP conversion
│  ├─ Responsive images
│  └─ Edge caching
```

---

#### **Message Queue: RabbitMQ / Google Cloud Pub/Sub**

```
Use Cases:
├─ Email sending (Async)
├─ SMS sending (Async)
├─ LINE notifications (Async)
├─ Report generation (Long-running tasks)
└─ Data exports

Queue Structure:
├── email.queue
│   └── Send appointment reminders
├── sms.queue
│   └── Send OTP, Reminders
├── notification.queue
│   └─ Push notifications
└── report.queue
    └── Generate monthly reports

Example (Bull Queue with Redis):
import { Queue } from 'bull';

const emailQueue = new Queue('email', {
  redis: { host: 'localhost', port: 6379 }
});

// Producer (Add job)
emailQueue.add('send-reminder', {
  to: 'patient@example.com',
  subject: 'Appointment Reminder',
  appointmentId: '123'
});

// Consumer (Process job)
emailQueue.process('send-reminder', async (job) => {
  const { to, subject, appointmentId } = job.data;
  await sendEmail(to, subject, appointmentId);
});
```

---

#### **Audit Logs: MongoDB**

```
Why MongoDB for Logs?
├─ Write-heavy workload (Better than PostgreSQL for logs)
├─ Flexible schema (Log structure may vary)
├─ TTL indexes (Auto-delete old logs)
└─ Fast writes

Log Structure:
{
  "_id": ObjectId("..."),
  "timestamp": ISODate("2026-08-31T10:30:00Z"),
  "clinicId": "clinic-001",
  "userId": "user-123",
  "action": "patient.update",
  "resource": "patient",
  "resourceId": "patient-456",
  "changes": {
    "phone": {
      "old": "0812345678",
      "new": "0823456789"
    }
  },
  "ipAddress": "103.xxx.xxx.xxx",
  "userAgent": "Mozilla/5.0..."
}

// TTL Index (Auto-delete after 7 years)
db.audit_logs.createIndex(
  { "timestamp": 1 },
  { expireAfterSeconds: 220752000 } // 7 years
);
```

---

### **4. INFRASTRUCTURE & DEVOPS**

#### **Cloud Provider: Google Cloud Platform (Recommended)**

```
Why GCP?
├─ Bangkok region (asia-southeast1) - Low latency
├─ PDPA compliant (Data residency)
├─ Excellent AI/ML services (Pre-built APIs)
├─ Competitive pricing
└─ Good for startups (Credits available)

Core Services:
├─ Google Kubernetes Engine (GKE)
│  └─ Container orchestration
│
├─ Cloud SQL for PostgreSQL
│  └─ Managed database
│
├─ Cloud Memorystore (Redis)
│  └─ Managed caching
│
├─ Cloud Storage
│  └─ File storage
│
├─ Cloud CDN
│  └─ Content delivery
│
├─ Cloud Functions (Serverless)
│  └─ Event-driven tasks
│
├─ Cloud Pub/Sub
│  └─ Message queue
│
├─ Cloud Logging & Monitoring
│  └─ Observability
│
└─ Cloud IAM
   └─ Access control

Cost Estimate (MVP - 150 clinics):
├─ GKE Cluster: $150-300/month
├─ Cloud SQL (db-n1-standard-2): $120/month
├─ Cloud Memorystore (1GB): $30/month
├─ Cloud Storage: $20-50/month
├─ Cloud CDN: $30-80/month
├─ Others (Logging, Monitoring): $50/month
└─ Total: ~$400-600/month
```

**Alternative: AWS (If you prefer)**
```
Core Services:
├─ EKS (Kubernetes)
├─ RDS for PostgreSQL
├─ ElastiCache (Redis)
├─ S3 (Storage)
├─ CloudFront (CDN)
└─ Lambda (Serverless)
```

---

#### **Container Orchestration: Kubernetes (GKE/EKS)**

```yaml
# Deployment example (Backend API)
apiVersion: apps/v1
kind: Deployment
metadata:
  name: clinic-api
  namespace: production
spec:
  replicas: 3 # 3 pods for high availability
  selector:
    matchLabels:
      app: clinic-api
  template:
    metadata:
      labels:
        app: clinic-api
    spec:
      containers:
      - name: api
        image: gcr.io/clinic-saas/api:v1.2.3
        ports:
        - containerPort: 3000
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: db-secret
              key: url
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /ready
            port: 3000
          initialDelaySeconds: 5
          periodSeconds: 5
---
# Service (Load Balancer)
apiVersion: v1
kind: Service
metadata:
  name: clinic-api-service
spec:
  type: LoadBalancer
  selector:
    app: clinic-api
  ports:
  - protocol: TCP
    port: 80
    targetPort: 3000
---
# Horizontal Pod Autoscaler
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: clinic-api-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: clinic-api
  minReplicas: 2
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
```

---

#### **CI/CD Pipeline**

```yaml
# .github/workflows/deploy.yml (GitHub Actions)
name: Build and Deploy

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run tests
        run: npm test
      
      - name: Run linter
        run: npm run lint
      
      - name: TypeScript check
        run: npm run type-check

  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Build Docker image
        run: |
          docker build -t gcr.io/${{ secrets.GCP_PROJECT }}/clinic-api:${{ github.sha }} .
      
      - name: Push to GCR
        run: |
          echo ${{ secrets.GCP_SA_KEY }} | docker login -u _json_key --password-stdin https://gcr.io
          docker push gcr.io/${{ secrets.GCP_PROJECT }}/clinic-api:${{ github.sha }}

  deploy:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - name: Deploy to GKE
        run: |
          gcloud container clusters get-credentials clinic-cluster --region asia-southeast1
          kubectl set image deployment/clinic-api api=gcr.io/${{ secrets.GCP_PROJECT }}/clinic-api:${{ github.sha }}
          kubectl rollout status deployment/clinic-api
```

---

#### **Monitoring & Observability**

```
Stack:
├─ Application Performance Monitoring (APM)
│  ├─ Datadog (Recommended - All-in-one)
│  │  ├─ APM traces
│  │  ├─ Metrics
│  │  ├─ Logs
│  │  └─ Real User Monitoring (RUM)
│  │
│  └─ New Relic (Alternative)
│
├─ Metrics
│  ├─ Prometheus (Open-source)
│  └─ Grafana (Visualization)
│
├─ Logging
│  ├─ ELK Stack (Elasticsearch, Logstash, Kibana)
│  └─ Google Cloud Logging (Managed)
│
├─ Error Tracking
│  └─ Sentry (Real-time error tracking)
│
├─ Uptime Monitoring
│  ├─ UptimeRobot (External monitoring)
│  └─ Pingdom (Alternative)
│
└─ Alerting
   └─ PagerDuty (On-call management)

Key Metrics to Track:
├─ Response time (p50, p95, p99)
├─ Error rate (% of requests)
├─ Throughput (requests per second)
├─ Database query time
├─ Cache hit rate
├─ Queue length (RabbitMQ)
└─ CPU & Memory usage
```

---

### **5. SECURITY STACK**

```
Authentication & Authorization:
├─ JWT (JSON Web Tokens)
│  ├─ Access token (15 min expiry)
│  └─ Refresh token (7 days expiry)
│
├─ OAuth 2.0 / OpenID Connect
│  └─ Social login (Google, Facebook)
│
├─ Multi-Factor Authentication (MFA)
│  └─ TOTP (Google Authenticator)
│
└─ API Keys (For integrations)

Encryption:
├─ At Rest
│  ├─ Database encryption (AES-256)
│  └─ File storage encryption
│
├─ In Transit
│  └─ TLS 1.3 (HTTPS only)
│
└─ Application Level
   └─ Field-level encryption (Sensitive data)

Security Tools:
├─ Web Application Firewall (WAF)
│  └─ Cloudflare WAF (Managed rules)
│
├─ DDoS Protection
│  └─ Cloudflare (Layer 3-7 protection)
│
├─ Vulnerability Scanning
│  ├─ Snyk (Dependency scanning)
│  └─ OWASP ZAP (Penetration testing)
│
├─ Secrets Management
│  ├─ Google Secret Manager
│  └─ AWS Secrets Manager
│
└─ SIEM (Security Information and Event Management)
   └─ Splunk / Elastic SIEM (For compliance)
```

---

### **6. EXTERNAL INTEGRATIONS**

```
Payment Gateways:
├─ 2C2P (Thailand primary)
│  ├─ Credit/Debit cards
│  ├─ PromptPay QR
│  └─ Installments
│
├─ Omise (Alternative)
│  ├─ Better API
│  └─ Lower fees
│
└─ Stripe (International)
   └─ For global expansion

Communication:
├─ SMS
│  ├─ Thai SMS providers
│  └─ Twilio (International backup)
│
├─ LINE Official Account
│  ├─ LINE Messaging API
│  ├─ LINE Login
│  └─ LINE Pay
│
├─ WhatsApp Business API
│  └─ Twilio / MessageBird
│
└─ Email
   ├─ SendGrid (Transactional)
   └─ AWS SES (Cost-effective)

AI/ML Services:
├─ Google Cloud AI
│  ├─ Translation API
│  ├─ Speech-to-Text
│  ├─ Natural Language API
│  └─ Vision API
│
└─ OpenAI API
   ├─ GPT-4 (Text generation)
   ├─ Whisper (Speech-to-text)
   └─ DALL-E (Image generation - optional)
```

---

## 🎯 **RECOMMENDED STARTER TECH STACK (MVP)**

### **Frontend:**
```
✅ React 18 + TypeScript
✅ Vite (Build tool)
✅ Ant Design (UI library)
✅ Tailwind CSS
✅ Redux Toolkit + RTK Query
✅ React Router v6
✅ React Hook Form + Zod
✅ Day.js
✅ react-i18next
```

### **Backend:**
```
✅ Node.js 20 + TypeScript
✅ NestJS 10
✅ Prisma 5 (ORM)
✅ PostgreSQL 15
✅ Redis 7
✅ Passport.js (Auth)
✅ Bull (Queue)
✅ Socket.io (Real-time)
```

### **Infrastructure:**
```
✅ Google Cloud Platform (GCP)
✅ Google Kubernetes Engine (GKE)
✅ Cloud SQL for PostgreSQL
✅ Cloud Memorystore (Redis)
✅ Cloud Storage
✅ Cloudflare CDN + WAF
✅ GitHub Actions (CI/CD)
```

### **Monitoring:**
```
✅ Datadog (APM)
✅ Sentry (Error tracking)
✅ UptimeRobot (Uptime monitoring)
```

---

## 💰 **ESTIMATED COSTS (Monthly)**

### **Development (One-time):**
```
├─ Domain name: ฿400-800/year
├─ SSL Certificate: FREE (Let's Encrypt)
├─ Design tools (Figma Pro): $15/seat/month
└─ Development tools: $0-200/month
```

### **Infrastructure (Recurring):**

| Service | MVP (150 users) | Growth (500 users) | Scale (2000 users) |
|---------|-----------------|--------------------|--------------------|
| **GKE Cluster** | $200 | $400 | $1,000 |
| **Cloud SQL** | $120 | $250 | $600 |
| **Redis** | $30 | $80 | $200 |
| **Storage + CDN** | $80 | $200 | $500 |
| **Monitoring (Datadog)** | $100 | $300 | $800 |
| **APIs (SMS, Email, AI)** | $150 | $500 | $1,500 |
| **Total/month** | **~$680** | **~$1,730** | **~$4,600** |

### **Third-party Services:**
```
├─ SendGrid (Email): $0-15/month (Free tier OK for MVP)
├─ Thai SMS: ฿0.35-0.50/SMS (Usage-based)
├─ LINE OA: FREE (Basic plan)
├─ 2C2P: 2.9% + ฿10/transaction
├─ Google Translation API: $20/1M characters
└─ Sentry: $26/month (Team plan)
```

---

## 📈 **SCALABILITY PLAN**

### **Phase 1: MVP (0-500 clinics)**
```
Current Stack ✅
- Handles 10K-50K requests/day
- Single region (Bangkok)
- Vertical scaling (Bigger instances)
```

### **Phase 2: Growth (500-2000 clinics)**
```
Upgrades:
├─ Horizontal scaling (More pods)
├─ Database read replicas
├─ Redis cluster
├─ CDN for all static assets
└─ Multi-zone deployment (High availability)
```

### **Phase 3: Scale (2000+ clinics)**
```
Architecture Changes:
├─ Microservices split
│  ├─ Patient Service
│  ├─ Appointment Service
│  ├─ Billing Service
│  └─ AI/ML Service
│
├─ Multi-region deployment
│  ├─ Bangkok (Primary)
│  ├─ Singapore (DR + SEA)
│  └─ US (International expansion)
│
├─ Database sharding
│  └─ Shard by clinic_id
│
└─ Elasticsearch cluster
   └─ 3+ nodes for resilience
```

---

## 🚀 **GETTING STARTED GUIDE**

### **Week 1: Setup Development Environment**

```bash
# 1. Install Node.js 20 LTS
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install 20
nvm use 20

# 2. Install pnpm (Faster than npm)
npm install -g pnpm

# 3. Create NestJS project
pnpm add -g @nestjs/cli
nest new clinic-saas-api
cd clinic-saas-api

# 4. Install core dependencies
pnpm add @nestjs/config @nestjs/jwt @nestjs/passport passport passport-jwt
pnpm add @prisma/client bcrypt class-validator class-transformer
pnpm add @nestjs/bull bull redis

# 5. Install Prisma
pnpm add -D prisma
npx prisma init

# 6. Setup Docker for local development
# docker-compose.yml
version: '3.8'
services:
  postgres:
    image: postgres:15
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password
      POSTGRES_DB: clinic_saas_dev
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

volumes:
  postgres_data:

# 7. Start services
docker-compose up -d

# 8. Run Prisma migrations
npx prisma migrate dev --name init

# 9. Start development server
pnpm run start:dev
```

### **Week 2: Frontend Setup**

```bash
# 1. Create React app with Vite
pnpm create vite clinic-saas-web --template react-ts
cd clinic-saas-web

# 2. Install dependencies
pnpm add react-router-dom @reduxjs/toolkit react-redux
pnpm add antd @ant-design/icons
pnpm add axios @tanstack/react-query
pnpm add react-hook-form zod @hookform/resolvers
pnpm add dayjs i18next react-i18next

# 3. Install Tailwind CSS
pnpm add -D tailwindcss postcss autoprefixer
npx tailwindcss init -p

# 4. Start dev server
pnpm run dev
```

---

## 📚 **RECOMMENDED LEARNING RESOURCES**

### **NestJS:**
- Official Docs: https://docs.nestjs.com
- Course: "NestJS Zero to Hero" (Udemy)
- YouTube: Marius Espejo, Traversy Media

### **React + TypeScript:**
- Official React Docs: https://react.dev
- TypeScript Handbook: https://www.typescriptlang.org/docs
- Course: "React + TypeScript" (Frontend Masters)

### **System Design:**
- Book: "System Design Interview" by Alex Xu
- YouTube: ByteByteGo
- Website: https://github.com/donnemartin/system-design-primer

### **Prisma:**
- Official Docs: https://www.prisma.io/docs
- YouTube: Prisma Official Channel

---

## 🎉 **สรุป Tech Stack**

| Layer | Technology | Why? |
|-------|-----------|------|
| **Frontend** | React 18 + TypeScript | Industry standard, Large community |
| **Mobile** | React Native | Code sharing with web (80%+) |
| **Backend** | NestJS + TypeScript | Enterprise-grade, Scalable architecture |
| **Database** | PostgreSQL 15 | ACID, HIPAA-ready, Mature |
| **Cache** | Redis 7 | Fast, Versatile (Cache + Queue + Pub/Sub) |
| **Search** | Elasticsearch 8 | Best for full-text search, Thai support |
| **Storage** | GCS / S3 | Reliable, Scalable, CDN-ready |
| **Queue** | Bull (Redis-based) | Simple, Reliable, Good DX |
| **Cloud** | Google Cloud Platform | Bangkok region, AI/ML services, PDPA |
| **Container** | Kubernetes (GKE) | Industry standard, Auto-scaling |
| **CI/CD** | GitHub Actions | Free for open-source, Easy setup |
| **Monitoring** | Datadog | All-in-one APM solution |

---
