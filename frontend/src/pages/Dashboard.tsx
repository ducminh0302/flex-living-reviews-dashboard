import React, { useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, BarChart3, Settings, RefreshCw } from 'lucide-react';
import { PropertyCard } from '../components/PropertyCard';
import { useProperties, useHealth } from '../hooks/useApi';
import { useMemoizedCalc, performanceMonitor } from '../utils/performance';
import { DashboardLoading, ErrorState } from '../components/LoadingStates';

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { data: properties, isLoading, error, refetch } = useProperties();
  const { data: healthData } = useHealth();

  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  // Memoized navigation handler
  const handlePropertyClick = useCallback((propertyId: string) => {
    navigate(`/property/${propertyId}`);
  }, [navigate]);

  // Memoized and cached overall statistics calculation
  const overallStats = useMemoizedCalc(
    () => {
      if (!properties) return null;
      
      performanceMonitor.startTiming('dashboard-stats-calculation');
      
      const stats = {
        totalProperties: properties.length,
        totalReviews: properties.reduce((acc, prop) => acc + prop.reviewStats.totalReviews, 0),
        totalSelectedReviews: properties.reduce((acc, prop) => acc + prop.reviewStats.selectedReviews, 0),
        averageRating: properties.length > 0 
          ? properties.reduce((acc, prop) => acc + prop.reviewStats.averageRating, 0) / properties.length
          : 0,
      };
      
      performanceMonitor.endTiming('dashboard-stats-calculation');
      return stats;
    },
    [properties],
    properties ? `dashboard-stats-${properties.length}-${properties.map(p => p.updatedAt).join('-')}` : undefined
  );

  // Memoized property sorting and filtering
  const sortedProperties = useMemo(() => {
    if (!properties) return [];
    
    return [...properties].sort((a, b) => {
      // Sort by average rating descending, then by total reviews descending
      if (a.reviewStats.averageRating !== b.reviewStats.averageRating) {
        return b.reviewStats.averageRating - a.reviewStats.averageRating;
      }
      return b.reviewStats.totalReviews - a.reviewStats.totalReviews;
    });
  }, [properties]);

  if (isLoading) {
    return <DashboardLoading />;
  }

  if (error) {
    return (
      <ErrorState
        title="Dashboard Loading Error"
        message={error instanceof Error ? error.message : 'Failed to load dashboard data'}
        onRetry={() => refetch()}
        retryLabel="Reload Dashboard"
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600">Manage your property reviews and ratings</p>
        </div>
        <div className="flex items-center space-x-3">
          {/* Health Status */}
          {healthData && (
            <div className="flex items-center space-x-2 text-sm">
              <div className={`w-2 h-2 rounded-full ${
                healthData.status === 'OK' ? 'bg-green-500' : 'bg-red-500'
              }`} />
              <span className={
                healthData.status === 'OK' ? 'text-green-600' : 'text-red-600'
              }>
                {healthData.status === 'OK' ? 'Connected' : 'Disconnected'}
              </span>
            </div>
          )}
          
          <button
            onClick={() => refetch()}
            className="flex items-center space-x-2 px-3 py-2 text-gray-600 hover:text-gray-900 transition-colors"
            title="Refresh data"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Overall Statistics */}
      {overallStats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <Building2 className="w-8 h-8 text-blue-600" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500">Properties</p>
                <p className="text-2xl font-bold text-gray-900">{overallStats.totalProperties}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <BarChart3 className="w-8 h-8 text-green-600" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500">Total Reviews</p>
                <p className="text-2xl font-bold text-gray-900">{overallStats.totalReviews}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <Settings className="w-8 h-8 text-purple-600" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500">Published</p>
                <p className="text-2xl font-bold text-gray-900">{overallStats.totalSelectedReviews}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-yellow-100 rounded-lg flex items-center justify-center">
                <span className="text-yellow-600 font-bold">★</span>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500">Avg Rating</p>
                <p className="text-2xl font-bold text-gray-900">
                  {overallStats.averageRating.toFixed(1)}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View Mode Toggle */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">Properties</h2>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setViewMode('cards')}
            className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
              viewMode === 'cards'
                ? 'bg-blue-100 text-blue-700'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Cards
          </button>
          <button
            onClick={() => setViewMode('table')}
            className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
              viewMode === 'table'
                ? 'bg-blue-100 text-blue-700'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Table
          </button>
        </div>
      </div>

      {/* Properties Grid */}
      {sortedProperties && sortedProperties.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sortedProperties.map((property) => (
            <PropertyCard
              key={property.id}
              property={property}
              onClick={() => handlePropertyClick(property.id)}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <Building2 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No properties found</h3>
          <p className="text-gray-500">
            Check your database connection or add some properties to get started.
          </p>
        </div>
      )}
    </div>
  );
};
