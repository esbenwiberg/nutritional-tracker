# Nutrition Tracking App - Development Plan

## Project Overview

A mobile-first Progressive Web App (PWA) for comprehensive nutrition tracking using AI-powered food image analysis.

### Problem Statement
Current solution using a custom GPT has issues with:
- Chat history clutter
- Unreliable memory retention
- Data compression corrupting nutrition logs
- No proper analytics or data persistence

### Solution
Build a dedicated web app with proper database storage, multi-user support, and AI-powered food analysis.

---

## Key Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Local Dev Priority | AI-agent friendly | Easy to spin up, test, iterate with Docker |
| Auth Provider | Firebase Auth | Separate from work Azure AD |
| Image Storage | None | Direct to function → LLM, no persistence |
| Offline Support | Skip for MVP | Simplify initial development |
| AI Provider | OpenAI GPT-4 Vision | Best food recognition |
| Testing | Unit tests from start | Quality from day one |
| Local Database | MongoDB in Docker | Cosmos DB emulator is problematic |
| Prod Database | Cosmos DB MongoDB API | Compatible with local MongoDB |

---

## Tech Stack

| Component | Technology | Rationale |
|-----------|------------|-----------|
| Frontend | React + TypeScript with Vite | Familiar stack, great for PWA |
| Backend | Azure Functions with Node.js | Cost-effective, event-driven, pay-per-use |
| Database Local | MongoDB 6.0 in Docker | AI-agent friendly, no emulator issues |
| Database Prod | Cosmos DB with MongoDB API | Compatible with local MongoDB, free tier available |
| Authentication | Firebase Auth | Separate from work systems, easy multi-user |
| AI/Vision | OpenAI GPT-4 Vision | Best food recognition capabilities |
| Local Dev | Docker Compose | Consistent environment, AI-agent friendly |
| Testing | Vitest + Jest | Unit tests for frontend and functions |

---

## Features to Track

- **Macros**: Protein, carbohydrates, fats, calories
- **Micronutrients**: Vitamins and minerals
- **Microbiome Health**: Gut-friendly food indicators
- **Activity Scores**: Manual activity logging
- **Analytics**: Daily/weekly summaries and trends

---

## Architecture

### Local Development Stack

```
┌─────────────────────────────────────────────────────────────┐
│                     Docker Compose                           │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌───────────────────┐   │
│  │  MongoDB    │  │   Azurite   │  │  Azure Functions  │   │
│  │  Database   │  │   Storage   │  │     Node.js       │   │
│  │  :27017     │  │  :10000-2   │  │     :7071         │   │
│  └─────────────┘  └─────────────┘  └───────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                              │
                    React Dev Server - Vite :5173
```

### Production Architecture

```
┌──────────────┐     ┌─────────────────┐     ┌─────────────┐
│  React PWA   │────►│ Azure Functions │────►│   OpenAI    │
│   Vercel     │     │  Consumption    │     │ GPT-4 Vision│
└──────────────┘     └────────┬────────┘     └─────────────┘
                              │
                    ┌─────────▼─────────┐
                    │    Cosmos DB      │
                    │  MongoDB API      │
                    │   Free Tier       │
                    └───────────────────┘
```

### Azure Functions - Single Responsibility

1. **AnalyzeImage**: Photo → OpenAI Vision API → Nutrition JSON
2. **SaveMeal**: Store meal and nutrition data
3. **GetMeals**: Retrieve meals by date range
4. **ManageCustomFoods**: CRUD for user custom foods
5. **GetAnalytics**: Generate summaries and statistics
6. **ManageUser**: Profile settings and preferences

### Data Flow

```
Mobile Camera → React PWA → AnalyzeImage Function → OpenAI Vision
                                      ↓
                              Nutrition Data JSON
                                      ↓
                              SaveMeal Function → MongoDB/Cosmos DB
                                      ↓
                           GetAnalytics Function → Dashboard
```

---

## Development Phases

### Phase 1: Local Development Environment

**Goal**: Create a Docker-based development stack that any developer or AI agent can spin up easily.

#### Tasks:
- [ ] Create project repository structure
- [ ] Set up Docker Compose with:
  - [ ] MongoDB 6.0 container
  - [ ] Azurite storage emulator container
  - [ ] Azure Functions container with Node.js 18
  - [ ] Network configuration between services
- [ ] Configure environment variables
  - [ ] Create .env.example with all required variables
  - [ ] Document local vs production values
- [ ] Create React TypeScript project with Vite
  - [ ] Set up project structure
  - [ ] Configure Vitest for unit testing
  - [ ] Add ESLint and Prettier
- [ ] Create seed data scripts for MongoDB
- [ ] Document setup with README.md
- [ ] Test full stack startup: `docker-compose up`

#### Deliverables:
- Working local environment with single command startup
- Sample data seeded automatically
- Unit test framework configured

---

### Phase 2: Core Function - Image Processing

**Goal**: Build the core feature - take a photo and get nutrition data back.

#### Tasks:
- [ ] Create Azure Functions project structure with TypeScript
- [ ] Set up Jest for function unit testing
- [ ] Implement AnalyzeImage Function:
  - [ ] Accept base64 image input via HTTP POST
  - [ ] Call OpenAI Vision API with food analysis prompt
  - [ ] Parse nutrition response into structured JSON
  - [ ] Return standardized nutrition data
  - [ ] Write unit tests with mocked OpenAI responses
- [ ] Build basic React mobile UI:
  - [ ] Camera access component with permissions handling
  - [ ] Photo capture and preview functionality
  - [ ] Display nutrition results in card format
  - [ ] Write component unit tests
- [ ] Set up local HTTPS for camera access using mkcert
- [ ] Create and refine OpenAI prompt for accurate food/nutrition analysis
- [ ] Test end-to-end flow locally

#### Deliverables:
- Working photo → nutrition analysis flow
- Basic mobile UI with camera integration
- Unit tests for function and components

---

### Phase 3: Data Persistence with Authentication

**Goal**: Store nutrition data permanently with user isolation.

#### Tasks:
- [ ] Design MongoDB data schema:
  - [ ] Users collection
  - [ ] Meals collection with userId index
  - [ ] CustomFoods collection
- [ ] Create database service layer with TypeScript interfaces
- [ ] Implement SaveMeal Function:
  - [ ] Validate incoming meal data
  - [ ] Save meal with userId
  - [ ] Write unit tests
- [ ] Implement GetMeals Function:
  - [ ] Query by userId and date range
  - [ ] Pagination support
  - [ ] Write unit tests
- [ ] Set up Firebase project for authentication
- [ ] Integrate Firebase Auth with Azure Functions:
  - [ ] JWT validation middleware
  - [ ] Extract userId from token
- [ ] Add authentication to React app:
  - [ ] Login and register screens
  - [ ] Protected route wrapper
  - [ ] Auth context and hooks
  - [ ] Write auth component tests
- [ ] Connect frontend to storage functions
- [ ] Test multi-user data isolation

#### Deliverables:
- Persistent data storage in MongoDB
- Firebase authentication working
- Meal history retrieval with user isolation

---

### Phase 4: User Customization

**Goal**: Allow users to manage custom foods and preferences.

#### Tasks:
- [ ] Implement ManageCustomFoods Function:
  - [ ] Create custom food item
  - [ ] List user custom foods
  - [ ] Update and delete operations
  - [ ] Write unit tests
- [ ] Implement ManageUser Function:
  - [ ] Get and update user profile
  - [ ] Store nutrition targets
  - [ ] Save dietary preferences
  - [ ] Write unit tests
- [ ] Build user settings UI:
  - [ ] Profile management screen
  - [ ] Daily macro targets editor
  - [ ] Custom food management list
  - [ ] Write component tests
- [ ] Implement meal history view:
  - [ ] List view grouped by date
  - [ ] Meal detail modal/screen
  - [ ] Edit and delete functionality
  - [ ] Write component tests

#### Deliverables:
- Custom food database per user
- User preferences and targets system
- Meal history browsing and editing

---

### Phase 5: Analytics and Insights

**Goal**: Provide meaningful insights from nutrition data.

#### Tasks:
- [ ] Implement GetAnalytics Function:
  - [ ] Daily summary calculations
  - [ ] Weekly trend aggregation
  - [ ] Nutrient target comparison
  - [ ] Write unit tests
- [ ] Build analytics dashboard:
  - [ ] Daily overview with progress bars
  - [ ] Weekly charts using a charting library
  - [ ] Micronutrient status indicators
  - [ ] Microbiome health score display
  - [ ] Write component tests
- [ ] Add activity logging:
  - [ ] Manual activity input form
  - [ ] Activity scoring calculation
- [ ] Implement data export:
  - [ ] Export to CSV format
  - [ ] Export to JSON format

#### Deliverables:
- Analytics dashboard with visualizations
- Trend tracking over time
- Data export capability

---

### Phase 6: Polish and Deployment

**Goal**: Production-ready deployment with proper error handling.

#### Tasks:
- [ ] Error handling throughout:
  - [ ] API failure recovery with retry logic
  - [ ] User-friendly error messages
  - [ ] Error boundary components
- [ ] Loading states and UX improvements:
  - [ ] Skeleton loaders
  - [ ] Optimistic updates
  - [ ] Toast notifications
- [ ] PWA configuration:
  - [ ] Service worker for caching
  - [ ] App manifest with icons
  - [ ] Install prompt handling
- [ ] Set up Azure resources:
  - [ ] Create Cosmos DB with MongoDB API
  - [ ] Deploy Azure Functions
  - [ ] Configure environment variables
- [ ] Deploy frontend to Vercel or Azure Static Web Apps
- [ ] Set up CI/CD pipeline with GitHub Actions
- [ ] User testing and bug fixes

#### Deliverables:
- Production deployment on Azure
- PWA installable on mobile
- CI/CD pipeline for automated deployments

---

## Project Structure

```
nutrition-tracker/
├── docker-compose.yml
├── .env.example
├── .env.local                    # Local dev - git ignored
├── README.md
├── package.json                  # Root workspace config
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Camera/
│   │   │   ├── MealCard/
│   │   │   ├── NutritionDisplay/
│   │   │   └── common/
│   │   ├── pages/
│   │   │   ├── Home/
│   │   │   ├── History/
│   │   │   ├── Analytics/
│   │   │   ├── Settings/
│   │   │   └── Auth/
│   │   ├── hooks/
│   │   │   ├── useAuth.ts
│   │   │   ├── useCamera.ts
│   │   │   └── useMeals.ts
│   │   ├── services/
│   │   │   ├── api.ts
│   │   │   ├── auth.ts
│   │   │   └── storage.ts
│   │   ├── types/
│   │   │   ├── meal.ts
│   │   │   ├── user.ts
│   │   │   └── nutrition.ts
│   │   └── test/
│   │       └── setup.ts
│   ├── package.json
│   ├── vite.config.ts
│   ├── vitest.config.ts
│   └── tsconfig.json
├── functions/
│   ├── src/
│   │   ├── functions/
│   │   │   ├── analyzeImage.ts
│   │   │   ├── saveMeal.ts
│   │   │   ├── getMeals.ts
│   │   │   ├── manageCustomFoods.ts
│   │   │   ├── getAnalytics.ts
│   │   │   └── manageUser.ts
│   │   ├── services/
│   │   │   ├── database.ts
│   │   │   ├── openai.ts
│   │   │   └── auth.ts
│   │   ├── types/
│   │   │   └── index.ts
│   │   └── middleware/
│   │       └── authMiddleware.ts
│   ├── test/
│   │   ├── analyzeImage.test.ts
│   │   ├── saveMeal.test.ts
│   │   └── mocks/
│   ├── package.json
│   ├── host.json
│   ├── local.settings.json
│   ├── jest.config.js
│   └── tsconfig.json
└── scripts/
    ├── seed-data.ts              # TypeScript seed script
    └── setup.sh
```

---

## Data Schema - MongoDB Collections

### meals Collection
```json
{
  "_id": "ObjectId",
  "userId": "firebase-uid",
  "timestamp": "2024-01-15T12:30:00Z",
  "imageAnalyzed": true,
  "foods": [
    {
      "name": "Grilled Chicken Breast",
      "portion": "150g",
      "macros": {
        "calories": 248,
        "protein": 46,
        "carbs": 0,
        "fat": 5
      },
      "micros": {
        "vitaminB6": 0.9,
        "iron": 1.2,
        "zinc": 2.1
      },
      "microbiomeScore": 6
    }
  ],
  "totals": {
    "calories": 248,
    "protein": 46,
    "carbs": 0,
    "fat": 5
  },
  "overallMicrobiomeScore": 6,
  "createdAt": "2024-01-15T12:30:00Z",
  "updatedAt": "2024-01-15T12:30:00Z"
}
```

### users Collection
```json
{
  "_id": "ObjectId",
  "firebaseUid": "firebase-uid",
  "email": "user@example.com",
  "displayName": "John Doe",
  "targets": {
    "calories": 2000,
    "protein": 150,
    "carbs": 200,
    "fat": 70
  },
  "preferences": {
    "dietaryRestrictions": ["vegetarian"],
    "units": "metric"
  },
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-15T12:30:00Z"
}
```

### customFoods Collection
```json
{
  "_id": "ObjectId",
  "userId": "firebase-uid",
  "name": "Homemade Protein Shake",
  "defaultPortion": "350ml",
  "macros": {
    "calories": 320,
    "protein": 40,
    "carbs": 25,
    "fat": 8
  },
  "micros": {},
  "microbiomeScore": 5,
  "createdAt": "2024-01-10T00:00:00Z"
}
```

---

## Local Development Commands

```bash
# Start full development stack
docker-compose up -d

# View logs
docker-compose logs -f

# Start React dev server - runs outside Docker for hot reload
cd frontend && npm run dev

# Run frontend tests
cd frontend && npm test

# Run function tests
cd functions && npm test

# Seed sample data
npx ts-node scripts/seed-data.ts

# Stop all containers
docker-compose down

# Reset database - removes volumes
docker-compose down -v
```

---

## Environment Variables

### .env.example
```env
# OpenAI
OPENAI_API_KEY=sk-your-key-here

# MongoDB - Local Development
MONGODB_CONNECTION_STRING=mongodb://localhost:27017/nutrition-tracker

# MongoDB - Production - Cosmos DB MongoDB API
# MONGODB_CONNECTION_STRING=mongodb://account:key@account.mongo.cosmos.azure.com:10255/nutrition-tracker?ssl=true&replicaSet=globaldb

# Firebase - Client Side
VITE_FIREBASE_API_KEY=your-firebase-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id

# Firebase - Server Side - for JWT validation
FIREBASE_PROJECT_ID=your-project-id

# Azure Functions - Local
FUNCTIONS_URL=http://localhost:7071/api

# Azure Functions - Production
# FUNCTIONS_URL=https://your-functions.azurewebsites.net/api
```

---

## Success Criteria

- [ ] Can take photo and get nutrition analysis in < 5 seconds
- [ ] Data persists reliably across sessions
- [ ] Multiple users can track independently
- [ ] Weekly summaries show accurate trends
- [ ] App works on mobile browsers
- [ ] Total Azure cost < $5/month for personal use