## Rakshak ICCC — Client Application

A modern Next.js-based command center interface for real-time disaster management and emergency response operations in Indore, Madhya Pradesh.

### Features

- **Real-time Map Visualization**: Interactive Leaflet-based map with hotspot overlays
- **Situational Awareness**: Live monitoring of risk zones and incident clusters
- **Ambulance Dispatch**: Integrated dispatch system with route optimization and green wave activation
- **AI Tactical Briefings**: Intelligent risk assessment and operational insights
- **Dark/Light Mode**: Military-grade UI with theme switching
- **Responsive Design**: Optimized for command center displays and mobile devices

### Tech Stack

- **Framework**: Next.js 16 with App Router
- **Styling**: Tailwind CSS v4 with custom design system
- **State Management**: Zustand
- **Data Fetching**: TanStack Query (React Query)
- **Maps**: Leaflet with React-Leaflet
- **Real-time**: Supabase Realtime
- **Icons**: Lucide React
- **Animations**: Framer Motion
- **Notifications**: React Hot Toast

## Getting Started

### Prerequisites

- Node.js 18+ and npm/yarn/pnpm
- Access to Rakshak API server (default: http://localhost:8000)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd rakshak/client
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   yarn install
   # or
   pnpm install
   ```

3. **Environment Setup**
   ```bash
   # Copy environment template
   cp .env.example .env.local

   # Edit .env.local with your configuration
   NEXT_PUBLIC_API_URL=http://localhost:8000
   NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```

4. **Start Development Server**
   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) to view the application.

### Build for Production

```bash
npm run build
npm start
```

### Development Commands

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint for code quality

## Project Structure

```
client/
├── app/                    # Next.js App Router
│   ├── globals.css        # Global styles and design system
│   ├── layout.tsx         # Root layout
│   └── page.tsx           # Main command center page
├── components/            # React components
│   ├── Providers.tsx      # Context providers (QueryClient, Toaster)
│   ├── map/               # Map-related components
│   └── ui/                # UI components (TopBar, Sidebar, etc.)
├── hooks/                 # Custom React hooks
├── lib/                   # Utilities and API functions
├── store/                 # Zustand state management
└── public/                # Static assets
```

## API Integration

The client integrates with the Rakshak API server for:

- **Hotspots**: Real-time risk zone data
- **Telemetry**: Incident reporting and location tracking
- **AI Briefings**: Tactical intelligence and risk assessment
- **Ambulance Tracking**: Route optimization and dispatch management

## Contributing

1. Follow the existing code style and component patterns
2. Use TypeScript for type safety
3. Test components with React Query for data fetching
4. Maintain dark-mode-first design principles
5. Ensure mobile responsiveness

## Deployment

The application is optimized for deployment on Vercel, Netlify, or any Node.js hosting platform.

For production deployment, ensure environment variables are properly configured and the API server is accessible.
