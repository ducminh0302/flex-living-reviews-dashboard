import React, { Suspense } from 'react';
import { ErrorBoundary } from './ErrorBoundary';
import { DashboardLoading, PropertyManagementLoading, Spinner } from './LoadingStates';

interface LazyRouteProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  errorFallback?: React.ReactNode;
  loadingType?: 'dashboard' | 'property' | 'default';
}

// Enhanced lazy route wrapper with appropriate loading states
export const LazyRoute: React.FC<LazyRouteProps> = ({
  children,
  fallback,
  errorFallback,
  loadingType = 'default'
}) => {
  const getLoadingComponent = () => {
    if (fallback) return fallback;
    
    switch (loadingType) {
      case 'dashboard':
        return <DashboardLoading />;
      case 'property':
        return <PropertyManagementLoading />;
      default:
        return (
          <div className="flex items-center justify-center min-h-96">
            <Spinner size="lg" />
          </div>
        );
    }
  };

  return (
    <ErrorBoundary fallback={errorFallback}>
      <Suspense fallback={getLoadingComponent()}>
        {children}
      </Suspense>
    </ErrorBoundary>
  );
};

// Pre-configured lazy route components for different page types
export const DashboardRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <LazyRoute loadingType="dashboard">
    {children}
  </LazyRoute>
);

export const PropertyRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <LazyRoute loadingType="property">
    {children}
  </LazyRoute>
);

export const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <LazyRoute loadingType="default">
    {children}
  </LazyRoute>
);
