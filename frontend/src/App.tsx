import { Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Dashboard } from './pages/Dashboard';
import { PropertyManagement } from './pages/PropertyManagement';
import { PublicHomepage } from './pages/PublicHomepage';
import { PublicPropertyReviews } from './pages/PublicPropertyReviews';
import { UnifiedReviewsDemo } from './pages/UnifiedReviewsDemo';
import { ErrorBoundary } from './components/ErrorBoundary';

// Enhanced query client with better error handling
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      retry: (failureCount, error: any) => {
        // Don't retry on 4xx errors (client errors)
        if (error?.response?.status >= 400 && error?.response?.status < 500) {
          return false;
        }
        // Retry up to 3 times for network/server errors
        return failureCount < 3;
      },
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: false, // Don't retry mutations by default
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<PublicHomepage />} />
        <Route path="/reviews/:id" element={<PublicPropertyReviews />} />
        
        {/* Manager Dashboard Routes */}
        <Route path="/dashboard" element={
          <ErrorBoundary>
            <div className="min-h-screen bg-gray-50">
              <header className="bg-white shadow-sm">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                  <div className="flex justify-between items-center h-16">
                    <h1 className="text-xl font-semibold text-gray-900">
                      Flex Living Reviews Dashboard
                    </h1>
                  </div>
                </div>
              </header>
              <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <Dashboard />
              </main>
            </div>
          </ErrorBoundary>
        } />
        <Route path="/property/:id" element={
          <ErrorBoundary>
            <div className="min-h-screen bg-gray-50">
              <header className="bg-white shadow-sm">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                  <div className="flex justify-between items-center h-16">
                    <h1 className="text-xl font-semibold text-gray-900">
                      Flex Living Reviews Dashboard
                    </h1>
                  </div>
                </div>
              </header>
              <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <PropertyManagement />
              </main>
            </div>
          </ErrorBoundary>
        } />
        <Route path="/property/:id/unified-reviews" element={
          <ErrorBoundary>
            <div className="min-h-screen bg-gray-50">
              <header className="bg-white shadow-sm">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                  <div className="flex justify-between items-center h-16">
                    <h1 className="text-xl font-semibold text-gray-900">
                      Flex Living Reviews Dashboard
                    </h1>
                  </div>
                </div>
              </header>
              <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <UnifiedReviewsDemo />
              </main>
            </div>
          </ErrorBoundary>
        } />
      </Routes>
    </QueryClientProvider>
  );
}

export default App;
