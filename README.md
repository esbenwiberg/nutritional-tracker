# 🥗 Nutrition Tracker

AI-powered nutrition tracking app with food image analysis using GPT-4 Vision.

## Overview

A mobile-first Progressive Web App (PWA) for comprehensive nutrition tracking. Take a photo of your food and get instant nutritional analysis powered by OpenAI's GPT-4 Vision.

### Features

- 📸 **AI Food Analysis** - Take a photo, get nutrition data
- 📊 **Macro Tracking** - Protein, carbs, fats, calories
- 🧬 **Micronutrient Tracking** - Vitamins and minerals
- 🦠 **Microbiome Health** - Gut-friendly food indicators
- 📈 **Analytics** - Daily/weekly summaries and trends
- 👥 **Multi-user Support** - Firebase authentication
- 📱 **PWA Support** - Install on mobile devices
- 🔔 **Toast Notifications** - User-friendly feedback
- ⚡ **Skeleton Loading** - Smooth loading states

## Tech Stack

| Component | Technology |
|-----------|------------|
| Frontend | React + TypeScript (Vite) |
| Backend | Azure Functions (Node.js) |
| Database (Local) | MongoDB 6.0 in Docker |
| Database (Prod) | Cosmos DB with MongoDB API |
| Authentication | Firebase Auth |
| AI/Vision | OpenAI GPT-4 Vision |
| Testing | Vitest (frontend), Jest (functions) |
| CI/CD | GitHub Actions |
| Frontend Hosting | Vercel |
| Backend Hosting | Azure Functions |

## Prerequisites

- [Node.js](https://nodejs.org/) >= 18.0.0
- [Docker](https://www.docker.com/) and Docker Compose
- [Azure Functions Core Tools](https://docs.microsoft.com/en-us/azure/azure-functions/functions-run-local) (optional, for local function development)

## Quick Start

### 1. Clone and Install

```bash
git clone https://github.com/your-username/nutrition-tracker.git
cd nutrition-tracker

# Install all dependencies
npm run install:all
```

### 2. Configure Environment

```bash
# Copy the example environment file
cp .env.example .env.local

# Edit .env.local with your API keys
# - Add your OpenAI API key
# - Add Firebase configuration (when ready)
```

### 3. Start Docker Services

```bash
# Start MongoDB and Azurite
docker-compose up -d

# View logs
docker-compose logs -f
```

### 4. Seed Sample Data (Optional)

```bash
npm run seed
```

### 5. Start Development Servers

In separate terminals:

```bash
# Terminal 1: Start the React frontend
npm run dev:frontend
# Opens at http://localhost:5173

# Terminal 2: Start Azure Functions (optional)
npm run dev:functions
# Opens at http://localhost:7071
```

## Project Structure

```
nutrition-tracker/
├── .github/
│   └── workflows/
│       └── deploy.yml          # CI/CD pipeline
├── docker-compose.yml          # Docker services configuration
├── .env.example                # Environment variables template
├── package.json                # Root workspace configuration
├── README.md                   # This file
├── plan.md                     # Development plan
├── frontend/                   # React TypeScript app
│   ├── src/
│   │   ├── components/         # React components
│   │   │   ├── ErrorBoundary/  # Error boundary component
│   │   │   ├── Toast/          # Toast notifications
│   │   │   ├── Skeleton/       # Loading skeletons
│   │   │   ├── LoadingSpinner/ # Loading spinner
│   │   │   └── InstallPrompt/  # PWA install prompt
│   │   ├── context/            # React contexts
│   │   │   ├── AuthContext.tsx
│   │   │   └── ToastContext.tsx
│   │   ├── pages/              # Page components
│   │   ├── hooks/              # Custom React hooks
│   │   ├── services/           # API services
│   │   ├── types/              # TypeScript types
│   │   └── test/               # Test setup
│   ├── public/
│   │   ├── manifest.json       # PWA manifest
│   │   └── icons/              # PWA icons
│   ├── vercel.json             # Vercel configuration
│   ├── package.json
│   ├── vite.config.ts
│   └── tsconfig.json
├── functions/                  # Azure Functions API
│   ├── src/
│   │   ├── functions/          # Function handlers
│   │   ├── services/           # Business logic
│   │   ├── utils/              # Utilities (error handling)
│   │   └── types/              # TypeScript types
│   ├── test/                   # Jest tests
│   ├── package.json
│   ├── host.json
│   └── local.settings.json
└── scripts/
    └── seed-data.ts            # Database seeding script
```

## Deployment

### Prerequisites for Deployment

1. **Azure Account** - For Azure Functions
2. **Vercel Account** - For frontend hosting
3. **Firebase Project** - For authentication
4. **MongoDB Atlas** - For production database (or Azure Cosmos DB)
5. **OpenAI API Key** - For food image analysis

### Setting Up Azure Resources

#### 1. Create Azure Function App

```bash
# Login to Azure
az login

# Create a resource group
az group create --name nutrition-tracker-rg --location eastus

# Create a storage account
az storage account create \
  --name nutritiontrackerstorage \
  --resource-group nutrition-tracker-rg \
  --location eastus \
  --sku Standard_LRS

# Create the Function App
az functionapp create \
  --name nutrition-tracker-api \
  --resource-group nutrition-tracker-rg \
  --storage-account nutritiontrackerstorage \
  --consumption-plan-location eastus \
  --runtime node \
  --runtime-version 20 \
  --functions-version 4
```

#### 2. Configure Function App Settings

```bash
# Set environment variables
az functionapp config appsettings set \
  --name nutrition-tracker-api \
  --resource-group nutrition-tracker-rg \
  --settings \
    MONGODB_CONNECTION_STRING="your-mongodb-connection-string" \
    OPENAI_API_KEY="your-openai-api-key" \
    FIREBASE_PROJECT_ID="your-firebase-project-id" \
    NODE_ENV="production"
```

#### 3. Enable CORS

```bash
az functionapp cors add \
  --name nutrition-tracker-api \
  --resource-group nutrition-tracker-rg \
  --allowed-origins "https://your-vercel-domain.vercel.app"
```

### Setting Up Vercel

#### 1. Install Vercel CLI

```bash
npm install -g vercel
```

#### 2. Deploy Frontend

```bash
cd frontend
vercel
```

#### 3. Configure Environment Variables in Vercel

Go to your Vercel project settings and add:

- `VITE_API_URL` - Your Azure Functions URL
- `VITE_FIREBASE_API_KEY` - Firebase API key
- `VITE_FIREBASE_AUTH_DOMAIN` - Firebase auth domain
- `VITE_FIREBASE_PROJECT_ID` - Firebase project ID
- `VITE_FIREBASE_STORAGE_BUCKET` - Firebase storage bucket
- `VITE_FIREBASE_MESSAGING_SENDER_ID` - Firebase messaging sender ID
- `VITE_FIREBASE_APP_ID` - Firebase app ID

### Setting Up CI/CD with GitHub Actions

#### 1. Add GitHub Secrets

Go to your repository Settings > Secrets and variables > Actions, and add:

**Vercel Secrets:**
- `VERCEL_TOKEN` - Your Vercel API token
- `VERCEL_ORG_ID` - Your Vercel organization ID
- `VERCEL_PROJECT_ID` - Your Vercel project ID

**Azure Secrets:**
- `AZURE_CREDENTIALS` - Azure service principal credentials (JSON)
- `AZURE_FUNCTION_APP_NAME` - Your Azure Function App name

**Firebase Secrets:**
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

**API Secrets:**
- `VITE_API_URL` - Your Azure Functions URL

#### 2. Create Azure Service Principal

```bash
az ad sp create-for-rbac \
  --name "nutrition-tracker-github" \
  --role contributor \
  --scopes /subscriptions/{subscription-id}/resourceGroups/nutrition-tracker-rg \
  --sdk-auth
```

Copy the JSON output and add it as `AZURE_CREDENTIALS` secret.

#### 3. Get Vercel Credentials

```bash
# Get your Vercel token from https://vercel.com/account/tokens

# Get org and project IDs
vercel link
cat .vercel/project.json
```

### Manual Deployment

#### Deploy Frontend to Vercel

```bash
cd frontend
npm run build
vercel --prod
```

#### Deploy Functions to Azure

```bash
cd functions
npm run build
func azure functionapp publish nutrition-tracker-api
```

## Available Scripts

### Root Level

| Command | Description |
|---------|-------------|
| `npm run install:all` | Install dependencies for all projects |
| `npm run dev:frontend` | Start React dev server |
| `npm run dev:functions` | Start Azure Functions locally |
| `npm run test` | Run all tests |
| `npm run test:frontend` | Run frontend tests |
| `npm run test:functions` | Run function tests |
| `npm run seed` | Seed sample data into MongoDB |
| `npm run docker:up` | Start Docker services |
| `npm run docker:down` | Stop Docker services |
| `npm run docker:logs` | View Docker logs |
| `npm run docker:reset` | Stop and remove all data |

### Frontend (`cd frontend`)

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite dev server |
| `npm run build` | Build for production |
| `npm run test` | Run Vitest tests |
| `npm run test:coverage` | Run tests with coverage |
| `npm run lint` | Run ESLint |
| `npm run format` | Format code with Prettier |

### Functions (`cd functions`)

| Command | Description |
|---------|-------------|
| `npm run build` | Compile TypeScript |
| `npm run start` | Start Azure Functions |
| `npm run test` | Run Jest tests |
| `npm run test:coverage` | Run tests with coverage |

## Docker Services

| Service | Port | Description |
|---------|------|-------------|
| MongoDB | 27017 | Database |
| Azurite Blob | 10000 | Azure Blob Storage emulator |
| Azurite Queue | 10001 | Azure Queue Storage emulator |
| Azurite Table | 10002 | Azure Table Storage emulator |
| Functions | 7071 | Azure Functions runtime |

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/health` | GET | Health check |
| `/api/analyze` | POST | Analyze food image |
| `/api/meals` | GET | Get meals |
| `/api/meals` | POST | Save meal |
| `/api/meals/{id}` | GET | Get meal by ID |
| `/api/meals/{id}` | PUT | Update meal |
| `/api/meals/{id}` | DELETE | Delete meal |
| `/api/user` | GET | Get user profile |
| `/api/user` | PUT | Update user profile |
| `/api/user/targets` | PUT | Update nutrition targets |
| `/api/analytics` | GET | Get analytics data |
| `/api/custom-foods` | GET/POST/PUT/DELETE | Manage custom foods |
| `/api/activities` | GET/POST/DELETE | Manage activities |

## Environment Variables

### Frontend (.env)

| Variable | Description | Required |
|----------|-------------|----------|
| `VITE_API_URL` | Azure Functions URL | Yes |
| `VITE_FIREBASE_API_KEY` | Firebase API key | Yes |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase auth domain | Yes |
| `VITE_FIREBASE_PROJECT_ID` | Firebase project ID | Yes |
| `VITE_FIREBASE_STORAGE_BUCKET` | Firebase storage bucket | Yes |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase messaging sender ID | Yes |
| `VITE_FIREBASE_APP_ID` | Firebase app ID | Yes |

### Backend (local.settings.json / Azure App Settings)

| Variable | Description | Required |
|----------|-------------|----------|
| `MONGODB_CONNECTION_STRING` | MongoDB connection string | Yes |
| `OPENAI_API_KEY` | OpenAI API key for GPT-4 Vision | Yes |
| `FIREBASE_PROJECT_ID` | Firebase project ID | Yes |
| `NODE_ENV` | Environment (development/production) | No |

## PWA Features

The app is a Progressive Web App with:

- **Installable** - Add to home screen on mobile devices
- **Offline Support** - Basic caching for static assets
- **App-like Experience** - Standalone display mode
- **Fast Loading** - Service worker caching

### Installing the PWA

1. Open the app in a supported browser (Chrome, Edge, Safari)
2. Look for the "Install" prompt or use browser menu
3. Click "Install" or "Add to Home Screen"

## Testing

### Frontend Tests (Vitest)

```bash
cd frontend
npm test              # Run tests in watch mode
npm run test:coverage # Run with coverage report
```

### Function Tests (Jest)

```bash
cd functions
npm test              # Run tests
npm run test:coverage # Run with coverage report
```

## Development Workflow

1. **Start Docker services**: `npm run docker:up`
2. **Start frontend**: `npm run dev:frontend`
3. **Make changes** and see hot reload
4. **Run tests**: `npm run test`
5. **Stop services**: `npm run docker:down`

## Troubleshooting

### Docker Issues

```bash
# Reset everything and start fresh
npm run docker:reset
npm run docker:up
```

### MongoDB Connection Issues

Ensure MongoDB is running:
```bash
docker-compose ps
```

Check MongoDB logs:
```bash
docker-compose logs mongodb
```

### Port Conflicts

If ports are in use, modify `docker-compose.yml` or stop conflicting services.

### PWA Not Installing

- Ensure you're using HTTPS (or localhost)
- Check that manifest.json is being served correctly
- Verify service worker is registered

### Toast Notifications Not Showing

- Ensure ToastProvider wraps your app
- Check browser console for errors

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests
5. Submit a pull request

## License

MIT License - see LICENSE file for details.
